// Messages between the app and the service worker (src/service-worker). Every worker message is
// about one page and carries that page's URL (`pageKey`): the user may have moved on meanwhile, or
// the request may only have preloaded a page.

/** App -> worker: delete every data cache (sent on logout). */
export const CLEAR_DATA_CACHES = 'clear-data-caches';

/** App -> worker: refetch the cached page and data for `url` (sent when the window regains focus). */
export const REVALIDATE = 'revalidate';

/**
 * App -> worker: was this page's document served from the cache? Sent once after mount, because a
 * message the worker posts while it answers the navigation arrives before the page listens.
 */
export const CACHE_STATUS = 'cache-status';

/**
 * Worker -> app: a revalidation finished. `updated` is true when the server answered (also with a
 * redirect to /login or a 404), so the page should reload its data; false on a network error or a
 * server failure.
 */
export const REVALIDATED = 'revalidated';

/** Worker -> app: the page or its data came from the cache (offline, a failing server or a slow network). */
export const SERVED_FROM_CACHE = 'served-from-cache';

/** Worker -> app: a data request was answered by the network, so what the page shows is fresh. */
export const SERVED_FROM_NETWORK = 'served-from-network';

export type AppMessage =
	| { type: typeof CLEAR_DATA_CACHES }
	| { type: typeof REVALIDATE; url: string }
	| { type: typeof CACHE_STATUS };

export type WorkerMessage =
	| { type: typeof REVALIDATED; updated: boolean; url: string }
	| { type: typeof SERVED_FROM_CACHE; url: string }
	| { type: typeof SERVED_FROM_NETWORK; url: string };
