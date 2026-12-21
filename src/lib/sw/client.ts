// App side of the service worker: on focus, have the worker refetch the current cached page and
// then reload its data, so stale-while-revalidate pages do not stay stale while the app is open.
import { REVALIDATE, REVALIDATED, type AppMessage, type WorkerMessage } from './messages.ts';
import { isCacheableRequest } from './rules.ts';

/** Focus and visibilitychange usually fire together; one revalidation is enough. */
const THROTTLE_MS = 2000;

/**
 * Calls `onFocus` whenever the window regains focus, and `reload` once fresh data for the current
 * page is available. Only allowlisted (cached) pages are reloaded, so forms elsewhere keep their
 * input. Returns a cleanup function.
 */
export function watchFocus(onFocus: () => void, reload: () => void): () => void {
	const sw = 'serviceWorker' in navigator ? navigator.serviceWorker : undefined;
	let last = 0;

	const onMessage = (event: MessageEvent) => {
		const message = event.data as WorkerMessage | null;
		if (message?.type === REVALIDATED && message.updated) reload();
	};

	const onRegainFocus = () => {
		if (document.visibilityState !== 'visible') return;
		const now = Date.now();
		if (now - last < THROTTLE_MS) return;
		last = now;

		onFocus();
		if (!isCacheableRequest(new URL(location.href), 'GET', location.origin)) return;
		const controller = sw?.controller;
		if (controller) {
			const message: AppMessage = { type: REVALIDATE, url: location.href };
			controller.postMessage(message);
		} else {
			reload();
		}
	};

	sw?.addEventListener('message', onMessage);
	window.addEventListener('focus', onRegainFocus);
	document.addEventListener('visibilitychange', onRegainFocus);
	return () => {
		sw?.removeEventListener('message', onMessage);
		window.removeEventListener('focus', onRegainFocus);
		document.removeEventListener('visibilitychange', onRegainFocus);
	};
}
