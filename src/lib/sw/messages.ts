// Messages between the app and the service worker (src/service-worker).

/** App -> worker: delete every data cache (sent on logout). */
export const CLEAR_DATA_CACHES = 'clear-data-caches';

/** App -> worker: refetch the cached page and data for `url` (sent when the window regains focus). */
export const REVALIDATE = 'revalidate';

/** Worker -> app: a revalidation finished; `updated` is true when fresh data is in the cache. */
export const REVALIDATED = 'revalidated';

export type AppMessage =
	{ type: typeof CLEAR_DATA_CACHES } | { type: typeof REVALIDATE; url: string };

export type WorkerMessage = { type: typeof REVALIDATED; updated: boolean };
