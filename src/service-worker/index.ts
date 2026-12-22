// Hand-rolled service worker (PWA decision): precaches the app shell, serves an allowlist of
// read-only pages network-first with the cache as offline fallback, never writes offline. Caching
// decisions live in src/lib/sw/rules.ts and src/lib/sw/network-first.ts so they are unit-tested;
// this file only wires them to the Cache API and dispatches.
import { self } from '$app/service-worker';
import { immutable, assets } from '$app/manifest';
import { version } from '$app/env';
import {
	CACHE_STATUS,
	CLEAR_DATA_CACHES,
	REVALIDATE,
	REVALIDATED,
	SERVED_FROM_CACHE,
	type AppMessage,
	type WorkerMessage
} from '#lib/sw/messages.ts';
import { fetchAndStore, networkFirst, type CacheIO } from '#lib/sw/network-first.ts';
import { offlineHtml } from '#lib/sw/offline.ts';
import {
	cacheKey,
	dataUrl,
	isCacheableRequest,
	isGatewayFailure,
	isServerFailure,
	pageKey,
	strategyFor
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

/** Bumped by every clear; a response whose request started before a clear is not stored. */
let generation = 0;

async function clearDataCaches() {
	generation++;
	for (const key of await caches.keys()) {
		if (key.startsWith(DATA_PREFIX)) await caches.delete(key);
	}
}

const io: CacheIO = {
	fetch: (request) => fetch(request),
	match: async (key) => (await caches.open(DATA_CACHE)).match(key),
	put: async (key, response, expected) => {
		const cache = await caches.open(DATA_CACHE);
		if (generation !== expected) return;
		await cache.put(key, response);
	},
	clear: clearDataCaches,
	generation: () => generation
};

/**
 * Clients whose document came from the cache, with that page's URL. The page asks once it listens
 * (CACHE_STATUS): a message posted while the navigation is answered arrives before the page has a
 * listener.
 */
const staleClients = new Map<string, string>();

async function postTo(clientId: string, message: WorkerMessage) {
	if (!clientId) return;
	const client = await self.clients.get(clientId);
	client?.postMessage(message);
}

function offlinePage(): Response {
	return new Response(offlineHtml(), {
		status: 503,
		headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }
	});
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

self.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = new URL(request.url);
	const strategy = strategyFor(
		{ url, method: request.method, mode: request.mode },
		self.location.origin,
		PRECACHED
	);

	switch (strategy.kind) {
		case 'cache-first':
			event.respondWith((async () => (await caches.match(url.pathname)) ?? fetch(request))());
			return;
		case 'network-first': {
			const navigate = request.mode === 'navigate';
			// A navigation's page does not exist yet: address it by its future client id.
			const clientId = navigate ? event.resultingClientId : event.clientId;
			event.respondWith(
				networkFirst(io, {
					url,
					// Navigations keep their own request, so redirects stay manual for the browser.
					request,
					navigate,
					timeoutMs: strategy.timeoutMs,
					sleep,
					waitUntil: (promise) => event.waitUntil(promise),
					notify: async (message) => {
						if (navigate && message.type === SERVED_FROM_CACHE)
							staleClients.set(clientId, message.url);
						else if (navigate) staleClients.delete(clientId);
						await postTo(clientId, message);
					},
					offline: offlinePage
				})
			);
			return;
		}
		case 'offline-fallback':
			// Only a failed navigation gets the offline page; the app's own errors pass through.
			event.respondWith(
				fetch(request).then(
					(response) => (isGatewayFailure(response) ? offlinePage() : response),
					() => offlinePage()
				)
			);
			return;
		case 'passthrough':
			return;
	}
});

/**
 * Refetches a page and its data when the window regains focus. True when the server answered both,
 * whatever it said: after a redirect to /login, a 401 or a 404 the page must reload its data too.
 */
async function revalidatePage(pageUrl: string): Promise<boolean> {
	const url = new URL(pageUrl);
	if (!isCacheableRequest(url, 'GET', self.location.origin)) return false;
	const responses = await Promise.all([
		fetchAndStore(io, cacheKey(url)),
		fetchAndStore(io, cacheKey(dataUrl(url)))
	]);
	for (const response of responses) {
		if (!response || (await isServerFailure(response))) return false;
	}
	return true;
}

self.addEventListener('message', (event) => {
	const message = event.data as AppMessage | null;
	const source = event.source instanceof Client ? event.source : null;
	if (message?.type === CLEAR_DATA_CACHES) {
		event.waitUntil(clearDataCaches());
	} else if (message?.type === REVALIDATE) {
		event.waitUntil(
			(async () => {
				const updated = await revalidatePage(message.url);
				const url = pageKey(new URL(message.url));
				const reply: WorkerMessage = { type: REVALIDATED, updated, url };
				source?.postMessage(reply);
			})()
		);
	} else if (message?.type === CACHE_STATUS && source) {
		const url = staleClients.get(source.id);
		if (url === undefined) return;
		staleClients.delete(source.id);
		const reply: WorkerMessage = { type: SERVED_FROM_CACHE, url };
		source.postMessage(reply);
	}
});
