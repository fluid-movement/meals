// Messages between the app and the service worker (src/service-worker).

/** App -> worker: delete every data cache (sent on logout). */
export const CLEAR_DATA_CACHES = 'clear-data-caches';

/** App -> worker: refetch the cached page and data for `url` (sent when the window regains focus). */
export const REVALIDATE = 'revalidate';

/**
 * App -> worker: was this page's document served from the cache? Sent once after mount, because a
 * message the worker posts while it answers the navigation arrives before the page listens.
 */
export const CACHE_STATUS = 'cache-status';

/** Worker -> app: a revalidation finished; `updated` is true when fresh data is in the cache. */
export const REVALIDATED = 'revalidated';

/** Worker -> app: the page or its data came from the cache (offline or a slow network). */
export const SERVED_FROM_CACHE = 'served-from-cache';

/** Worker -> app: a data request was answered by the network, so what the page shows is fresh. */
export const SERVED_FROM_NETWORK = 'served-from-network';

export type AppMessage =
	| { type: typeof CLEAR_DATA_CACHES }
	| { type: typeof REVALIDATE; url: string }
	| { type: typeof CACHE_STATUS };

export type WorkerMessage =
	| { type: typeof REVALIDATED; updated: boolean }
	| { type: typeof SERVED_FROM_CACHE }
	| { type: typeof SERVED_FROM_NETWORK };
