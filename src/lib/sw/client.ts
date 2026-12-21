// App side of the service worker: registration (production only), the stale/offline flag, and
// focus revalidation (the worker refetches the current cached page, then the page reloads its data).
import {
	CACHE_STATUS,
	REVALIDATE,
	REVALIDATED,
	SERVED_FROM_CACHE,
	SERVED_FROM_NETWORK,
	type AppMessage,
	type WorkerMessage
} from './messages.ts';
import { isCacheableRequest } from './rules.ts';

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

/**
 * Calls `onChange(true)` when the worker answered this page or its data from the cache, and
 * `onChange(false)` once a later network answer arrives. Returns a cleanup function.
 */
export function watchCacheStatus(onChange: (stale: boolean) => void): () => void {
	if (!('serviceWorker' in navigator)) return () => {};
	const sw = navigator.serviceWorker;
	const onMessage = (event: MessageEvent) => {
		const message = event.data as WorkerMessage | null;
		if (message?.type === SERVED_FROM_CACHE) onChange(true);
		else if (message?.type === SERVED_FROM_NETWORK) onChange(false);
		else if (message?.type === REVALIDATED && message.updated) onChange(false);
	};
	sw.addEventListener('message', onMessage);
	// The document itself may have come from the cache before this listener existed.
	const query: AppMessage = { type: CACHE_STATUS };
	sw.controller?.postMessage(query);
	return () => sw.removeEventListener('message', onMessage);
}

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
