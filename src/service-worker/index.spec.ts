// Wiring test for the worker: loads src/service-worker/index.ts against a fake worker scope
// (Cache API, network, clients) and checks that it dispatches to the network-first strategy and
// that a logout clear stops in-flight responses from being stored. The strategy itself is tested
// in src/lib/sw/network-first.spec.ts.
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { de } from '#lib/i18n/de.ts';
import {
	CACHE_STATUS,
	CLEAR_DATA_CACHES,
	REVALIDATE,
	REVALIDATED,
	SERVED_FROM_CACHE
} from '#lib/sw/messages.ts';

const ORIGIN = 'https://meal.example';

type Listener = (event: unknown) => void;
const listeners = new Map<string, Listener>();

vi.mock('$app/service-worker', () => ({
	self: {
		location: { origin: 'https://meal.example' },
		addEventListener: (type: string, listener: Listener) => listeners.set(type, listener),
		skipWaiting: () => Promise.resolve(),
		clients: { claim: () => Promise.resolve(), get: () => Promise.resolve(undefined) }
	}
}));
vi.mock('$app/manifest', () => ({ immutable: [], assets: [] }));
vi.mock('$app/env', () => ({ version: 'test' }));

/** In-memory CacheStorage with just what the worker uses. */
const stores = new Map<string, Map<string, Response>>();
const cacheStorage = {
	open: (name: string) => {
		const store = stores.get(name) ?? new Map<string, Response>();
		stores.set(name, store);
		return Promise.resolve({
			match: (key: string) => Promise.resolve(store.get(key)?.clone()),
			put: (key: string, response: Response) => {
				store.set(key, response);
				return Promise.resolve();
			}
		});
	},
	keys: () => Promise.resolve([...stores.keys()]),
	delete: (name: string) => Promise.resolve(stores.delete(name)),
	match: () => Promise.resolve(undefined)
};

/** Requests of a page arrive as they are, the worker's own refetches as URL strings. */
let network: (request: Request | string) => Promise<Response>;

const json = (body: unknown) =>
	new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

/** Dispatches a fetch event; resolves with the worker's response and its background work. */
async function dispatchFetch(path: string, navigate = false) {
	let response: Promise<Response> | undefined;
	const background: Promise<unknown>[] = [];
	const request = new Request(new URL(path, ORIGIN));
	// The Request constructor refuses mode 'navigate'.
	if (navigate) Object.defineProperty(request, 'mode', { value: 'navigate' });
	listeners.get('fetch')!({
		request,
		clientId: '',
		resultingClientId: navigate ? FakeClient.ID : '',
		respondWith: (r: Promise<Response>) => (response = r),
		waitUntil: (p: Promise<unknown>) => background.push(p)
	});
	expect(response).toBeDefined();
	const result = await response!;
	return {
		response: result,
		settled: async () => {
			for (let i = 0; i < background.length; i++) await background[i];
		}
	};
}

class FakeClient {
	static readonly ID = 'client-1';
	readonly id = FakeClient.ID;
	readonly received: unknown[] = [];
	postMessage(message: unknown) {
		this.received.push(message);
	}
}

/** Sends a message from a page; resolves with what the worker answered it. */
async function dispatchMessage(data: unknown) {
	const source = new FakeClient();
	const background: Promise<unknown>[] = [];
	listeners.get('message')!({
		data,
		source,
		waitUntil: (p: Promise<unknown>) => background.push(p)
	});
	await Promise.all(background);
	return source.received;
}

const DATA_CACHE = 'data-test';
const KEY = `${ORIGIN}/meals/__data.json`;

beforeAll(async () => {
	vi.stubGlobal('caches', cacheStorage);
	vi.stubGlobal('fetch', (request: Request | string) => network(request));
	vi.stubGlobal('Client', FakeClient);
	await import('./index.ts');
});

beforeEach(() => stores.clear());

describe('service worker wiring', () => {
	it('answers a data request from the network although a cached copy exists', async () => {
		await (await cacheStorage.open(DATA_CACHE)).put(KEY, json({ type: 'data', nodes: ['old'] }));
		network = () => Promise.resolve(json({ type: 'data', nodes: ['fresh'] }));

		const { response, settled } = await dispatchFetch(
			'/meals/__data.json?x-sveltekit-invalidated=11'
		);
		await settled();

		expect(await response.json()).toEqual({ type: 'data', nodes: ['fresh'] });
		expect(await stores.get(DATA_CACHE)!.get(KEY)!.clone().json()).toEqual({
			type: 'data',
			nodes: ['fresh']
		});
	});

	it('falls back to the cached copy when the network fails', async () => {
		await (await cacheStorage.open(DATA_CACHE)).put(KEY, json({ type: 'data', nodes: ['old'] }));
		network = () => Promise.reject(new TypeError('Failed to fetch'));

		const { response } = await dispatchFetch('/meals/__data.json');
		expect(await response.json()).toEqual({ type: 'data', nodes: ['old'] });
	});

	it('does not store a response that started before a logout clear', async () => {
		let resolve!: (response: Response) => void;
		network = () => new Promise((r) => (resolve = r));

		const pending = dispatchFetch('/meals/__data.json');
		await dispatchMessage({ type: CLEAR_DATA_CACHES });
		resolve(json({ type: 'data', nodes: ['household data'] }));
		const { settled } = await pending;
		await settled();

		expect(stores.get(DATA_CACHE)?.has(KEY) ?? false).toBe(false);
	});
});

describe('server failures', () => {
	it('answers a page load with the cached page and tells the new page once it asks', async () => {
		const cache = await cacheStorage.open(DATA_CACHE);
		await cache.put(`${ORIGIN}/plan`, new Response('<html>old plan'));
		network = () => Promise.resolve(new Response('Internal Error', { status: 500 }));

		const { response, settled } = await dispatchFetch('/plan', true);
		await settled();
		expect(await response.text()).toBe('<html>old plan');

		const stale = { type: SERVED_FROM_CACHE, url: `${ORIGIN}/plan` };
		expect(await dispatchMessage({ type: CACHE_STATUS })).toEqual([stale]);
		expect(await dispatchMessage({ type: CACHE_STATUS })).toEqual([]);
	});

	it.each(
		['/plan', '/tags', '/meals/new'].flatMap((path) =>
			[502, 503, 504].map((status) => ({ path, status }))
		)
	)('$path answered $status without a copy: the German offline page', async ({ path, status }) => {
		network = () => Promise.resolve(new Response('Bad Gateway', { status }));
		const { response } = await dispatchFetch(path, true);
		expect(response.status).toBe(503);
		expect(await response.text()).toContain(de.offline.title);
	});

	it.each(
		['/plan', '/tags'].flatMap((path) => [401, 404, 500].map((status) => ({ path, status })))
	)('$path answered $status without a copy: passed through', async ({ path, status }) => {
		const answer = new Response('app page', { status });
		network = () => Promise.resolve(answer);
		expect((await dispatchFetch(path, true)).response).toBe(answer);
	});

	it.each(['/meals', '/plan?/remove', '/settings/data/import'])(
		'never answers a POST to %s',
		(path) => {
			const respondWith = vi.fn();
			const request = new Request(new URL(path, ORIGIN), { method: 'POST' });
			listeners.get('fetch')!({ request, respondWith });
			expect(respondWith).not.toHaveBeenCalled();
		}
	);
});

describe('focus revalidation', () => {
	const PLAN = `${ORIGIN}/plan?week=2026-12-21`;
	const PLAN_DATA = `${ORIGIN}/plan/__data.json?week=2026-12-21`;
	const errorNode = (status: number) =>
		json({ type: 'data', nodes: [null, { type: 'error', error: { status, message: 'x' } }] });
	const page = () => new Response('<html>plan');

	/** Page and data replies of a revalidation of PLAN. */
	async function revalidate(html: () => Response, data: () => Response) {
		network = (request) =>
			Promise.resolve((request as string).includes('__data.json') ? data() : html());
		return dispatchMessage({ type: REVALIDATE, url: PLAN });
	}

	beforeEach(async () => {
		const cache = await cacheStorage.open(DATA_CACHE);
		await cache.put(PLAN_DATA, json({ type: 'data', nodes: ['old'] }));
	});

	it.each<[string, () => Response, () => Response]>([
		['a 500', () => new Response('x', { status: 500 }), () => new Response('x', { status: 500 })],
		['a 502 for the page only', () => new Response('x', { status: 502 }), () => errorNode(404)],
		['a 500 error node', page, () => errorNode(500)],
		[
			'a network error',
			page,
			() => {
				throw new TypeError('Failed to fetch');
			}
		]
	])('%s: updated is false and the copy stays', async (_, html, data) => {
		expect(await revalidate(html, data)).toEqual([
			{ type: REVALIDATED, updated: false, url: PLAN }
		]);
		expect(await stores.get(DATA_CACHE)!.get(PLAN_DATA)!.clone().json()).toEqual({
			type: 'data',
			nodes: ['old']
		});
	});

	it.each<[string, () => Response, () => Response, boolean]>([
		['a healthy answer', page, () => json({ type: 'data', nodes: ['new'] }), true],
		['a login redirect', page, () => json({ type: 'redirect', location: '/login' }), false],
		[
			'a 401',
			() => new Response('x', { status: 401 }),
			() => new Response('x', { status: 401 }),
			false
		],
		['a 404', () => new Response('x', { status: 404 }), () => errorNode(404), true]
	])('%s: updated is true', async (_, html, data, cacheKept) => {
		expect(await revalidate(html, data)).toEqual([{ type: REVALIDATED, updated: true, url: PLAN }]);
		expect(stores.has(DATA_CACHE)).toBe(cacheKept);
	});
});
