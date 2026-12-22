// Network-first fetching for the service worker, with every bit of I/O injected (network, cache,
// timer, messages) so it is unit-tested in the server project. The worker only wires it up.
//
// Freshness contract: online, pages and data always come from the network. The cache answers only
// when the network or the server fails (`isServerFailure`), or when an allowlisted page load is
// slower than its timeout; the page is then told (SERVED_FROM_CACHE) so it can show the stale
// banner.
import {
	REVALIDATED,
	SERVED_FROM_CACHE,
	SERVED_FROM_NETWORK,
	type WorkerMessage
} from './messages.ts';
import {
	cacheKey,
	isCompleteDataRequest,
	isDataRequest,
	isGatewayFailure,
	isServerFailure,
	isStorableResponse,
	pageKey,
	shouldClearOnResponse
} from './rules.ts';

/** The worker's network and data cache. */
export type CacheIO = {
	fetch: (request: Request | string) => Promise<Response>;
	match: (key: string) => Promise<Response | undefined>;
	/** Stores `response` unless the caches were cleared since `generation` was read. */
	put: (key: string, response: Response, generation: number) => Promise<void>;
	/** Deletes every data cache and increments the generation. */
	clear: () => Promise<void>;
	/** Incremented by every clear: a response that started before a clear is never stored. */
	generation: () => number;
};

export type NetworkFirstOptions = {
	/** The request URL (decides the cache key and whether a data reply is complete). */
	url: URL;
	/** What to fetch: the browser's own request, so a navigation keeps its manual redirects. */
	request: Request | string;
	/** A page load (offline page when nothing is cached) rather than a data request. */
	navigate: boolean;
	/** null: wait for the network however long it takes (data requests). */
	timeoutMs: number | null;
	sleep: (ms: number) => Promise<void>;
	/** Keeps the worker alive for background work (FetchEvent.waitUntil). */
	waitUntil: (promise: Promise<unknown>) => void;
	/** Posts to the page the request belongs to. */
	notify: (message: WorkerMessage) => Promise<void>;
	offline: () => Response;
};

/**
 * Applies a network response to the cache: a sign of a lost session (401, redirect to /login)
 * clears every data cache; a storable response is stored under `key`, unless `generation` is null
 * (do not store) or a clear happened since it was read.
 */
async function settle(
	io: CacheIO,
	key: string,
	response: Response,
	generation: number | null
): Promise<void> {
	if (await shouldClearOnResponse(response)) {
		await io.clear();
		return;
	}
	if (generation === null || !(await isStorableResponse(response))) return;
	if (io.generation() !== generation) return;
	await io.put(key, response.clone(), generation);
}

/**
 * Fetches `request` (default: the normalized `key`) and updates the cache (`generation` null:
 * never store). Returns the response, or null on a network error; a server failure is returned like
 * any response and the caller classifies it. Also used for background refreshes and focus
 * revalidation.
 */
export async function fetchAndStore(
	io: CacheIO,
	key: string,
	request: Request | string = key,
	generation: number | null = io.generation()
): Promise<Response | null> {
	let response: Response;
	try {
		response = await io.fetch(request);
	} catch {
		return null;
	}
	await settle(io, key, response, generation);
	return response;
}

const TIMEOUT = Symbol('timeout');

/** Answers an allowlisted page load or data request network-first (see the contract above). */
export async function networkFirst(io: CacheIO, options: NetworkFirstOptions): Promise<Response> {
	const { url, request, navigate, timeoutMs, waitUntil, notify } = options;
	const key = cacheKey(url);
	const page = pageKey(url);
	const generation = io.generation();
	const data = isDataRequest(url);
	// A partial data reply ("skip" nodes) is returned but never stored under the canonical key.
	const complete = !data || isCompleteDataRequest(url);

	const network = fetchAndStore(io, key, request, complete ? generation : null)
		.catch(() => null)
		.then(async (response) => ({
			response,
			failed: response === null || (await isServerFailure(response))
		}));
	const afterNetwork = (response: Response) => {
		// The canonical entry holds every node: refresh it from the normalized URL instead.
		if (!complete) waitUntil(fetchAndStore(io, key, key, generation));
		// A manual redirect (navigation) hides its target: follow it in the background so a move
		// to /login still clears the caches.
		if (response.type === 'opaqueredirect') waitUntil(fetchAndStore(io, key, key, generation));
		if (data) waitUntil(notify({ type: SERVED_FROM_NETWORK, url: page }));
		return response;
	};
	/** Nothing cached: a server's own answer is shown, except a proxy's page on a page load. */
	const withoutCache = (response: Response | null): Response => {
		if (navigate && (!response || isGatewayFailure(response))) return options.offline();
		return response ?? Response.error();
	};
	const answer = async ({ response, failed }: Awaited<typeof network>): Promise<Response> => {
		if (response && !failed) return afterNetwork(response);
		const cached = await io.match(key);
		if (!cached) return withoutCache(response);
		waitUntil(notify({ type: SERVED_FROM_CACHE, url: page }));
		return cached;
	};

	if (timeoutMs === null) return answer(await network);

	const first = await Promise.race([
		network,
		options.sleep(timeoutMs).then((): typeof TIMEOUT => TIMEOUT)
	]);
	if (first !== TIMEOUT) return answer(first);

	// Slow network: show the cached page now; the late response still lands in the cache (the
	// request is never aborted) and tells the page to reload its data.
	const cached = await io.match(key);
	if (!cached) return answer(await network);
	waitUntil(notify({ type: SERVED_FROM_CACHE, url: page }));
	waitUntil(
		network.then(async ({ response, failed }) => {
			// A late failure changes nothing: the cached page and its banner stay.
			if (response?.ok && !failed) await notify({ type: REVALIDATED, updated: true, url: page });
		})
	);
	return cached;
}
