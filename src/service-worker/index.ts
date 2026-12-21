// Hand-rolled service worker (PWA decision): precaches the app shell, serves an allowlist of
// read-only pages stale-while-revalidate, never writes offline. Caching decisions live in
// src/lib/sw/rules.ts so they are unit-tested.
import { self } from '$app/service-worker';
import { immutable, assets } from '$app/manifest';
import { version } from '$app/env';
import { CLEAR_DATA_CACHES, REVALIDATE, REVALIDATED, type AppMessage } from '#lib/sw/messages.ts';
import type { WorkerMessage } from '#lib/sw/messages.ts';
import { offlineHtml } from '#lib/sw/offline.ts';
import {
	cacheKey,
	isCacheableRequest,
	isDataRequest,
	isStorableResponse,
	shouldClearOnResponse
} from '#lib/sw/rules.ts';

const STATIC_CACHE = `static-${version}`;
/** Data caches are versioned too: cached pages reference this build's immutable assets. */
const DATA_CACHE = `data-${version}`;
const DATA_PREFIX = 'data-';

const toPath = (path: string) => (path.startsWith('/') ? path : `/${path}`);
const PRECACHE = [...immutable, ...assets].map((file) => toPath(file.path));
const PRECACHED = new Set(PRECACHE);

self.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			const cache = await caches.open(STATIC_CACHE);
			await cache.addAll(PRECACHE);
			await self.skipWaiting();
		})()
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const key of await caches.keys()) {
				if (key !== STATIC_CACHE && key !== DATA_CACHE) await caches.delete(key);
			}
			await self.clients.claim();
		})()
	);
});

async function clearDataCaches() {
	for (const key of await caches.keys()) {
		if (key.startsWith(DATA_PREFIX)) await caches.delete(key);
	}
}

/**
 * Fetches `key` from the network and updates the data cache. Returns the response, or null when
 * offline. A sign of a lost session (401, landed on /login) clears every data cache.
 */
async function revalidate(key: string, request: Request | string = key): Promise<Response | null> {
	let response: Response;
	try {
		response = await fetch(request);
	} catch {
		return null;
	}
	if (await shouldClearOnResponse(response)) {
		await clearDataCaches();
	} else if (await isStorableResponse(response)) {
		const cache = await caches.open(DATA_CACHE);
		await cache.put(key, response.clone());
	}
	return response;
}

/** Stale-while-revalidate for an allowlisted read. */
async function staleWhileRevalidate(event: FetchEvent, url: URL): Promise<Response> {
	const key = cacheKey(url);
	const cache = await caches.open(DATA_CACHE);
	const cached = await cache.match(key);
	// Background revalidation fetches the normalized URL and follows redirects, so a lost session
	// shows up as a landing on /login. For data requests that also means all nodes (no "skip"),
	// so the cached copy serves any later navigation.
	if (cached) {
		event.waitUntil(revalidate(key));
		return cached;
	}
	// A page navigation keeps its own request so redirects stay manual for the browser.
	const response = await revalidate(key, isDataRequest(url) ? key : event.request);
	if (response?.type === 'opaqueredirect') event.waitUntil(revalidate(key));
	if (response) return response;
	if (event.request.mode === 'navigate') return offlinePage();
	return Response.error();
}

function offlinePage(): Response {
	return new Response(offlineHtml(), {
		status: 503,
		headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }
	});
}

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;

	// Build output and static files: cache-first, they are versioned.
	if (PRECACHED.has(url.pathname)) {
		event.respondWith((async () => (await caches.match(url.pathname)) ?? fetch(request))());
		return;
	}

	if (isCacheableRequest(url, request.method, self.location.origin)) {
		event.respondWith(staleWhileRevalidate(event, url));
		return;
	}

	// Everything else goes to the network untouched; only a failed navigation gets the offline page.
	if (request.mode === 'navigate') {
		event.respondWith(fetch(request).catch(() => offlinePage()));
	}
});

/** Refetches a page and its data, e.g. when the window regains focus. */
async function revalidatePage(pageUrl: string): Promise<boolean> {
	const url = new URL(pageUrl);
	if (!isCacheableRequest(url, 'GET', self.location.origin)) return false;
	const data = new URL(url.href);
	data.pathname = `${url.pathname === '/' ? '' : url.pathname}/__data.json`;
	const [page, json] = await Promise.all([revalidate(cacheKey(url)), revalidate(cacheKey(data))]);
	return page !== null && json !== null;
}

self.addEventListener('message', (event) => {
	const message = event.data as AppMessage | null;
	if (message?.type === CLEAR_DATA_CACHES) {
		event.waitUntil(clearDataCaches());
	} else if (message?.type === REVALIDATE) {
		event.waitUntil(
			(async () => {
				const updated = await revalidatePage(message.url);
				const reply: WorkerMessage = { type: REVALIDATED, updated };
				event.source?.postMessage(reply);
			})()
		);
	}
});
