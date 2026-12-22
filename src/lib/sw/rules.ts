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

/**
 * Pages that are refreshed on focus but not cached offline. Pages with forms (new, edit, import),
 * /login and /surprise (random) are never refreshed.
 */
const FOCUS_ONLY_PAGES: readonly RegExp[] = [
	/^\/plan\/[^/]+$/,
	/^\/search$/,
	/^\/tags$/,
	/^\/stats$/
];

const LOGIN_PATH = '/login';

/** How long an allowlisted page load waits for the network before it shows the cached page. */
export const NAVIGATION_TIMEOUT_MS = 3000;

/**
 * How the worker answers a request:
 * - `cache-first`: precached build output and static files (versioned, never change).
 * - `network-first`: allowlisted pages and their `__data.json`. The cache is only a fallback:
 *   `timeoutMs` is null for data requests (they wait for the network and fall back only on a
 *   network error or a server failure) and NAVIGATION_TIMEOUT_MS for page loads (a slow network
 *   shows the cached page too).
 * - `offline-fallback`: any other page load goes to the network, and gets the offline page only
 *   when the network fails or a proxy answers for the app (502-504).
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

/** True for a page whose data is refreshed when the window regains focus. */
export function isFocusRefreshed(url: URL): boolean {
	return [...PAGE_ALLOWLIST, ...FOCUS_ONLY_PAGES].some((pattern) => pattern.test(url.pathname));
}

/** The URL of a page's complete `__data.json` (no invalidated mask). */
export function dataUrl(page: URL): URL {
	const data = new URL(page.href);
	data.hash = '';
	data.pathname = `${page.pathname === '/' ? '' : page.pathname}${DATA_SUFFIX}`;
	return data;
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

/**
 * Names the page a request or message belongs to: the page itself and its `__data.json` share one
 * key, which is the page's own URL (normalized like a cache key).
 */
export function pageKey(url: URL): string {
	const page = new URL(url.href);
	page.pathname = pagePath(url);
	return cacheKey(page);
}

/** The parts of a SvelteKit data reply the rules look at; every field is unchecked input. */
type DataReply = { type?: unknown; location?: unknown; nodes?: unknown };
type DataNode = { type?: unknown; error?: { status?: unknown } } | null;

/** Parsed once per response: several rules read the same reply, also after its body was used. */
const dataReplies = new WeakMap<Response, Promise<DataReply | null>>();

function dataReply(response: Response): Promise<DataReply | null> {
	let reply = dataReplies.get(response);
	if (!reply) {
		reply = parseDataReply(response);
		dataReplies.set(response, reply);
	}
	return reply;
}

async function parseDataReply(response: Response): Promise<DataReply | null> {
	const type = response.headers.get('content-type') ?? '';
	if (!type.includes('application/json')) return null;
	try {
		const body: unknown = await response.clone().json();
		return body && typeof body === 'object' ? body : null;
	} catch {
		// Not JSON after all.
		return null;
	}
}

/** Where a SvelteKit data response redirects to (`{"type":"redirect"}` with status 200), if it does. */
async function dataRedirectLocation(response: Response): Promise<string | null> {
	const reply = await dataReply(response);
	return reply?.type === 'redirect' && typeof reply.location === 'string' ? reply.location : null;
}

/**
 * The error nodes of a data reply: SvelteKit answers a failing `load` with status 200 and
 * `{"type":"error","error":{"status":500,...}}` in place of that node.
 */
async function errorNodes(response: Response): Promise<NonNullable<DataNode>[]> {
	const nodes = (await dataReply(response))?.nodes;
	if (!Array.isArray(nodes)) return [];
	return (nodes as DataNode[]).filter((node) => node?.type === 'error') as NonNullable<DataNode>[];
}

/**
 * True when the server failed, which counts like a network error: status 500-599 (the app's own
 * 500 or a proxy's 502-504), or a data reply with an error node of status 500 or higher. A 4xx is
 * an answer, not a failure.
 */
export async function isServerFailure(response: Response): Promise<boolean> {
	if (response.status >= 500 && response.status <= 599) return true;
	return (await errorNodes(response)).some((node) => Number(node.error?.status) >= 500);
}

/**
 * True when a proxy answered because the app is not reachable (e.g. during a redeploy). Its own
 * page is bare English text, so a page load gets the offline page instead.
 */
export function isGatewayFailure(response: Response): boolean {
	return response.status >= 502 && response.status <= 504;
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
 * SvelteKit data redirect or a data reply with an error node (which also arrive as a 200).
 */
export async function isStorableResponse(response: Response): Promise<boolean> {
	if (response.status !== 200 || response.redirected) return false;
	if ((await dataRedirectLocation(response)) !== null) return false;
	return (await errorNodes(response)).length === 0;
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
