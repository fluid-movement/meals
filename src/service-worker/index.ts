// Precaches the build and keeps the HTML of visited read-only pages. Every page request goes to the
// network and its answer is saved; the saved copy answers a page load only when the network or server
// fails or takes over 3 s, marked `data-stale`. Data requests are not handled here: the app asks for
// the page itself after a tap and after a refresh (src/lib/sw/client.svelte.ts).
import { self } from '$app/service-worker';
import { immutable, assets } from '$app/manifest';
import { version } from '$app/env';
import { offlineHtml } from '#lib/sw/offline.ts';
import { filesOf, MAX_SAVED, opensOffline, PAGES_CACHE } from '#lib/sw/pages.ts';

const LOAD_MS = 3000;
const PRECACHE = [...immutable, ...assets].map(({ path }) => (path[0] === '/' ? path : `/${path}`));
/** The login page, or its data after a tap in the app. */
const LOGIN = /^\/login(\/__data\.json)?$/;
const PRECACHED = new Set(PRECACHE);
/** The build that rendered a page (src/app.html); its files are in the cache of that name. */
const buildOf = (html: string) => /<html[^>]* data-build="(\d+)"/.exec(html)?.[1];

// Page requests are numbered when they start. An answer is saved unless a later request for the
// same page was already saved, or the saved pages were deleted meanwhile.
let requests = 0;
let cleared = 0;
const saved = new Map<string, number>();

async function clear() {
	cleared = ++requests;
	await caches.delete(PAGES_CACHE);
}

/** Whether the files of a build are stored: stored all at once or not at all. */
async function hasFiles(build: string): Promise<boolean> {
	const name = filesOf(build);
	return (await caches.has(name)) && (await (await caches.open(name)).keys()).length > 0;
}

async function save(key: string, response: Response, number: number) {
	if (response.status !== 200) return;
	const html = await response.text();
	const build = buildOf(html);
	// Not a page of this app, or it could not open offline: its files are not stored (yet).
	if (!build || !(await hasFiles(build))) return;
	const cache = await caches.open(PAGES_CACHE);
	if (number < cleared || number < (saved.get(key) ?? 0)) return;
	saved.set(key, number);
	await cache.put(key, new Response(html, { headers: response.headers }));
	const keys = await cache.keys(); // oldest save first
	for (const old of keys.slice(0, Math.max(0, keys.length - MAX_SAVED))) await cache.delete(old);
}

self.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			await (await caches.open(filesOf(version))).addAll(PRECACHE);
			await self.skipWaiting();
		})()
	);
});

/** Drops the files of older builds that no saved page needs. */
async function dropOldBuilds() {
	const cache = await caches.open(PAGES_CACHE);
	const needed = new Set<string | undefined>();
	for (const key of await cache.keys()) needed.add(buildOf(await (await cache.match(key))!.text()));
	for (const name of await caches.keys()) {
		const build = name.replace(/^\w+-/, '');
		if (Number(build) < Number(version) && !needed.has(build)) await caches.delete(name);
	}
}

self.addEventListener('activate', (event) => {
	event.waitUntil(Promise.all([self.clients.claim(), dropOldBuilds()]));
});

async function savedCopy(url: URL): Promise<Response | undefined> {
	const cache = await caches.open(PAGES_CACHE);
	const copy = await cache.match(url.href);
	if (copy) {
		const html = (await copy.text()).replace('<html', '<html data-stale');
		return new Response(html, { headers: copy.headers });
	}
	// Searches are not saved: show the library without the filter.
	if (url.pathname === '/meals' && url.search && (await cache.match('/meals'))) {
		return Response.redirect('/meals', 302);
	}
}

/** The login page itself, reached directly or by a redirect: it answers only without a session. */
const isLogin = (r: Response) => r.ok && LOGIN.test(new URL(r.url).pathname);

/** No answer of the app: none at all, a server error, or a proxy's 404 while the app restarts. */
const failed = (r: Response | null) =>
	!r || r.status >= 500 || (r.status === 404 && !r.headers.has('x-sveltekit-page'));

const offlinePage = () =>
	new Response(offlineHtml(), {
		status: 503,
		headers: {
			'content-type': 'text/html; charset=utf-8',
			'cache-control': 'no-store'
		}
	});

async function loadPage(event: FetchEvent, url: URL): Promise<Response> {
	const number = ++requests;
	const keeps = opensOffline(url);
	const opens = keeps || url.pathname === '/meals'; // a search falls back to the library
	const network = fetch(event.request).catch(() => null);
	event.waitUntil(
		network.then((r) => {
			if (r && isLogin(r)) return clear();
			if (r && keeps) return save(url.href, r.clone(), number);
		})
	);
	if (event.request.mode !== 'navigate') return (await network) ?? Response.error();
	if (opens) {
		const first = await Promise.race([
			network,
			new Promise<null>((resolve) => setTimeout(() => resolve(null), LOAD_MS))
		]);
		const copy = failed(first) ? await savedCopy(url) : undefined;
		if (copy) return copy;
	}
	const response = await network;
	// A 500 is the app's own error page.
	return !response || (failed(response) && response.status !== 500) ? offlinePage() : response;
}

self.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = new URL(request.url);
	url.hash = '';
	if (url.origin !== self.location.origin) return;
	// Its answer ends the session. A page asked for before it must not be saved afterwards.
	if (request.method === 'POST' && url.pathname === '/logout') {
		return event.respondWith(fetch(request).catch(offlinePage).finally(clear));
	}
	if (request.method !== 'GET') return;
	if (url.pathname.startsWith('/_app/immutable/')) {
		// From any build we hold: a saved page may be older than this worker.
		event.respondWith(caches.match(url.pathname).then((hit) => hit ?? fetch(request)));
	} else if (PRECACHED.has(url.pathname)) {
		event.respondWith(
			caches
				.match(url.pathname, { cacheName: filesOf(version) })
				.then((hit) => hit ?? fetch(request))
		);
	} else if (request.mode === 'navigate' || opensOffline(url) || LOGIN.test(url.pathname)) {
		event.respondWith(loadPage(event, url));
	}
});
