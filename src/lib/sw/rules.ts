// Caching rules of the service worker (src/service-worker). Pure, so they are unit-tested in the
// server project; the worker only wires them to the Cache API.

/** Suffix of SvelteKit's data requests (`/meals/__data.json` belongs to the `/meals` page). */
const DATA_SUFFIX = '/__data.json';

const INVALIDATED_PARAM = 'x-sveltekit-invalidated';

/** SvelteKit's internal query parameters that do not change what a response means. */
const INTERNAL_PARAMS = [INVALIDATED_PARAM];

/** Read-only pages the worker caches for offline use. `/meals/new` is a form, not a meal. */
const PAGE_ALLOWLIST: readonly RegExp[] = [
	/^\/meals$/,
	/^\/meals\/(?!new$)[^/]+$/,
	/^\/plan$/,
	/^\/requests$/
];

const LOGIN_PATH = '/login';

/** How long an allowlisted page load waits for the network before it shows the cached page. */
export const NAVIGATION_TIMEOUT_MS = 3000;

/**
 * How the worker answers a request:
 * - `cache-first`: precached build output and static files (versioned, never change).
 * - `network-first`: allowlisted pages and their `__data.json`. The cache is only a fallback:
 *   `timeoutMs` is null for data requests (they wait for the network and fall back only on a
 *   network error) and NAVIGATION_TIMEOUT_MS for page loads (a slow network shows the cached page).
 * - `offline-fallback`: any other page load goes to the network, and gets the offline page only
 *   when the network fails.
 * - `passthrough`: everything else; the worker does not answer it.
 */
export type Strategy =
	| { kind: 'cache-first' }
	| { kind: 'network-first'; timeoutMs: number | null }
	| { kind: 'offline-fallback' }
	| { kind: 'passthrough' };

export type StrategyRequest = { url: URL; method: string; mode: RequestMode };

/** Picks the strategy for a request; `precached` holds the pathnames of the precached files. */
export function strategyFor(
	request: StrategyRequest,
	origin: string,
	precached: ReadonlySet<string>
): Strategy {
	const { url, method, mode } = request;
	if (method !== 'GET' || url.origin !== origin) return { kind: 'passthrough' };
	if (precached.has(url.pathname)) return { kind: 'cache-first' };
	const navigate = mode === 'navigate';
	if (isCacheableRequest(url, method, origin)) {
		const timed = navigate && !isDataRequest(url);
		return { kind: 'network-first', timeoutMs: timed ? NAVIGATION_TIMEOUT_MS : null };
	}
	return navigate ? { kind: 'offline-fallback' } : { kind: 'passthrough' };
}

/**
 * True unless a data request asks for only some nodes. SvelteKit's `x-sveltekit-invalidated` mask
 * has one digit per node; a `0` makes the server answer `{"type":"skip"}` for that node, so such a
 * reply must not be stored under the canonical (stripped) key.
 */
export function isCompleteDataRequest(url: URL): boolean {
	const mask = url.searchParams.get(INVALIDATED_PARAM);
	return mask === null || /^1+$/.test(mask);
}

/** True for a SvelteKit data request (`…/__data.json`). */
export function isDataRequest(url: URL): boolean {
	return url.pathname === DATA_SUFFIX || url.pathname.endsWith(DATA_SUFFIX);
}

/** The page path a request reads: strips the data suffix of a `__data.json` request. */
export function pagePath(url: URL): string {
	if (!isDataRequest(url)) return url.pathname;
	return url.pathname.slice(0, -DATA_SUFFIX.length) || '/';
}

/**
 * True when the worker may answer the request from its data cache: a same-origin GET of an
 * allowlisted page or its `__data.json`. Everything else (/api, /share, /login, /logout, export
 * downloads, other pages) is never cached.
 */
export function isCacheableRequest(url: URL, method: string, origin: string): boolean {
	if (method !== 'GET' || url.origin !== origin) return false;
	const path = pagePath(url);
	return PAGE_ALLOWLIST.some((pattern) => pattern.test(path));
}

/**
 * The cache key of a request URL: drops the hash and SvelteKit's internal parameters, keeps
 * meaningful ones (e.g. `?week=`) in a stable order.
 */
export function cacheKey(url: URL): string {
	const key = new URL(url.href);
	key.hash = '';
	for (const name of INTERNAL_PARAMS) key.searchParams.delete(name);
	key.searchParams.sort();
	return key.href;
}

/** Where a SvelteKit data response redirects to (`{"type":"redirect"}` with status 200), if it does. */
async function dataRedirectLocation(response: Response): Promise<string | null> {
	const type = response.headers.get('content-type') ?? '';
	if (!type.includes('application/json')) return null;
	try {
		const body: unknown = await response.clone().json();
		if (
			body &&
			typeof body === 'object' &&
			(body as { type?: unknown }).type === 'redirect' &&
			typeof (body as { location?: unknown }).location === 'string'
		) {
			return (body as { location: string }).location;
		}
	} catch {
		// Not JSON after all: not a redirect.
	}
	return null;
}

function isLoginPath(location: string, base: string): boolean {
	try {
		return new URL(location, base).pathname === LOGIN_PATH;
	} catch {
		return false;
	}
}

/**
 * True when a network response may go into the data cache: status 200, not redirected, and not a
 * SvelteKit data redirect (which also arrives as a 200).
 */
export async function isStorableResponse(response: Response): Promise<boolean> {
	if (response.status !== 200 || response.redirected) return false;
	return (await dataRedirectLocation(response)) === null;
}

/**
 * True when a revalidation shows the session is gone: a 401, a redirect that landed on /login,
 * a manual redirect to /login, or a SvelteKit data redirect to /login. The worker then deletes
 * every data cache.
 */
export async function shouldClearOnResponse(response: Response): Promise<boolean> {
	if (response.status === 401) return true;
	const base = response.url || 'http://localhost';
	if (response.redirected && isLoginPath(response.url, base)) return true;
	const location = response.headers.get('location');
	if (response.status >= 300 && response.status < 400 && location && isLoginPath(location, base)) {
		return true;
	}
	const dataLocation = await dataRedirectLocation(response);
	return dataLocation !== null && isLoginPath(dataLocation, base);
}
