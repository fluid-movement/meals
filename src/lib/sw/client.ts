// App side of the service worker: registration (production only) and the wiring of page freshness
// (src/lib/sw/page-freshness.ts) to the browser: worker messages, focus and navigation.
import { CACHE_STATUS, REVALIDATE, type AppMessage } from './messages.ts';
import { createPageFreshness, type ReceivedMessage } from './page-freshness.ts';
import { isCacheableRequest, isFocusRefreshed } from './rules.ts';

const SCRIPT_URL = '/service-worker.js';

/** Caches the worker creates (src/service-worker/index.ts). */
const WORKER_CACHE_PREFIXES = ['data-', 'static-'];

/** Set once the dev cleanup reloaded the tab, so it never reloads twice. */
const DEV_RELOAD_FLAG = 'meal-inspo:sw-dev-reload';

/** Registers the worker (production build; SvelteKit's own registration is off). */
export function registerWorker(): void {
	if (!('serviceWorker' in navigator)) return;
	navigator.serviceWorker.register(SCRIPT_URL).catch(() => {
		// No worker (private mode, unsupported): the app works online without it.
	});
}

/**
 * Under `pnpm dev` no worker runs: removes a registration left from an earlier dev session or a
 * production build on the same origin, deletes its caches and, if a worker controlled this page,
 * reloads once (guarded by sessionStorage, so it can never loop).
 */
export async function unregisterDevWorker(): Promise<void> {
	if (!('serviceWorker' in navigator)) return;
	const controlled = navigator.serviceWorker.controller !== null;
	const registrations = await navigator.serviceWorker.getRegistrations();
	const removed = await Promise.all(registrations.map((r) => r.unregister()));
	if ('caches' in window) {
		for (const key of await caches.keys()) {
			if (WORKER_CACHE_PREFIXES.some((prefix) => key.startsWith(prefix))) await caches.delete(key);
		}
	}
	if (controlled && removed.some(Boolean) && !sessionStorage.getItem(DEV_RELOAD_FLAG)) {
		sessionStorage.setItem(DEV_RELOAD_FLAG, '1');
		location.reload();
	}
}

/** Focus and visibilitychange usually fire together; one revalidation is enough. */
const THROTTLE_MS = 2000;

export type FreshnessOptions = {
	/** Called whenever the window regains focus. */
	onFocus: () => void;
	/** Called with the pages (`pageKey`) that show a saved copy, whenever that set changes. */
	onStale: (pages: ReadonlySet<string>) => void;
	/** Reloads the current page's data; called only after the server answered for this page. */
	reload: () => void;
};

/**
 * Listens to the worker's messages and to window focus. On focus the pages in the focus list
 * (`isFocusRefreshed`) are refreshed: cached pages through the worker, the others, and every page
 * without a worker, through the page's own check. Call `navigated` after every navigation.
 */
export function watchFreshness({ onFocus, onStale, reload }: FreshnessOptions): {
	navigated: () => void;
	stop: () => void;
} {
	const sw = 'serviceWorker' in navigator ? navigator.serviceWorker : undefined;
	const freshness = createPageFreshness({
		currentUrl: () => location.href,
		fetch: (url) => fetch(url),
		onStale,
		reload
	});
	let last = 0;

	/** The worker controlling this page, if it is the one that answers for the current page. */
	const answeringWorker = () =>
		isCacheableRequest(new URL(location.href), 'GET', location.origin)
			? (sw?.controller ?? null)
			: null;

	const onMessage = (event: MessageEvent) => {
		const message = event.data as ReceivedMessage | null;
		if (message) freshness.receive(message);
	};

	const onRegainFocus = () => {
		if (document.visibilityState !== 'visible') return;
		const now = Date.now();
		if (now - last < THROTTLE_MS) return;
		last = now;

		onFocus();
		if (!isFocusRefreshed(new URL(location.href))) return;
		const worker = answeringWorker();
		if (worker) {
			const message: AppMessage = { type: REVALIDATE, url: location.href };
			worker.postMessage(message);
		} else {
			void freshness.refresh();
		}
	};

	sw?.addEventListener('message', onMessage);
	window.addEventListener('focus', onRegainFocus);
	document.addEventListener('visibilitychange', onRegainFocus);
	// The document itself may have come from the cache before this listener existed.
	const query: AppMessage = { type: CACHE_STATUS };
	sw?.controller?.postMessage(query);

	return {
		navigated: () => freshness.navigated(answeringWorker() !== null),
		stop: () => {
			sw?.removeEventListener('message', onMessage);
			window.removeEventListener('focus', onRegainFocus);
			document.removeEventListener('visibilitychange', onRegainFocus);
		}
	};
}
