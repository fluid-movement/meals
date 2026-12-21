// Wiring test for the worker: loads src/service-worker/index.ts against a fake worker scope
// (Cache API, network, clients) and checks that it dispatches to the network-first strategy and
// that a logout clear stops in-flight responses from being stored. The strategy itself is tested
// in src/lib/sw/network-first.spec.ts.
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { CLEAR_DATA_CACHES } from '#lib/sw/messages.ts';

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

let network: (request: Request) => Promise<Response>;

const json = (body: unknown) =>
	new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

/** Dispatches a fetch event; resolves with the worker's response and its background work. */
async function dispatchFetch(path: string) {
	let response: Promise<Response> | undefined;
	const background: Promise<unknown>[] = [];
	listeners.get('fetch')!({
		request: new Request(new URL(path, ORIGIN)),
		clientId: '',
		resultingClientId: '',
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

async function dispatchMessage(data: unknown) {
	const background: Promise<unknown>[] = [];
	listeners.get('message')!({
		data,
		source: null,
		waitUntil: (p: Promise<unknown>) => background.push(p)
	});
	await Promise.all(background);
}

const DATA_CACHE = 'data-test';
const KEY = `${ORIGIN}/meals/__data.json`;

beforeAll(async () => {
	vi.stubGlobal('caches', cacheStorage);
	vi.stubGlobal('fetch', (request: Request) => network(request));
	vi.stubGlobal('Client', class {});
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
