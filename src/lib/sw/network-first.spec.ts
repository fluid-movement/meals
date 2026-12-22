import { describe, expect, it } from 'vitest';
import {
	REVALIDATED,
	SERVED_FROM_CACHE,
	SERVED_FROM_NETWORK,
	type WorkerMessage
} from './messages';
import {
	fetchAndStore,
	networkFirst,
	type CacheIO,
	type NetworkFirstOptions
} from './network-first';

const ORIGIN = 'https://meal.example';
const url = (path: string) => new URL(path, ORIGIN);

function deferred<T>() {
	let resolve!: (value: T) => void;
	let reject!: (reason: unknown) => void;
	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject };
}

const json = (body: unknown) =>
	new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

/** A fake worker: an in-memory cache, a scripted network, a manual timer and recorded messages. */
function setup(network: (request: Request | string) => Promise<Response>) {
	const store = new Map<string, Response>();
	let generation = 0;
	const fetched: string[] = [];
	const io: CacheIO = {
		fetch: (request) => {
			fetched.push(typeof request === 'string' ? request : request.url);
			return network(request);
		},
		match: (key) => Promise.resolve(store.get(key)?.clone()),
		put: (key, response, expected) => {
			if (expected === generation) store.set(key, response);
			return Promise.resolve();
		},
		clear: () => {
			generation++;
			store.clear();
			return Promise.resolve();
		},
		generation: () => generation
	};
	const messages: WorkerMessage[] = [];
	const background: Promise<unknown>[] = [];
	const timer = deferred<void>();
	const sleeps: number[] = [];
	const options = (
		path: string,
		extra: Partial<NetworkFirstOptions> = {}
	): NetworkFirstOptions => ({
		url: url(path),
		request: url(path).href,
		navigate: false,
		timeoutMs: null,
		sleep: (ms) => {
			sleeps.push(ms);
			return timer.promise;
		},
		waitUntil: (promise) => void background.push(promise),
		notify: (message) => {
			messages.push(message);
			return Promise.resolve();
		},
		offline: () => new Response('offline page', { status: 503 }),
		...extra
	});
	const settled = async () => {
		for (let i = 0; i < background.length; i++) await background[i];
	};
	return { io, store, fetched, messages, timer, sleeps, options, settled };
}

const PAGE = `${ORIGIN}/meals`;
const KEY = `${ORIGIN}/meals/__data.json`;

/** SvelteKit's data reply when one `load` fails: status 200, the status sits in the node. */
const failedLoad = (status: number) =>
	json({ type: 'data', nodes: [null, { type: 'error', error: { status, message: 'x' } }] });

describe('networkFirst', () => {
	it('returns the network response and stores it', async () => {
		const w = setup(() => Promise.resolve(json({ type: 'data', nodes: ['fresh'] })));
		w.store.set(KEY, json({ type: 'data', nodes: ['old'] }));

		const response = await networkFirst(w.io, w.options('/meals/__data.json'));
		await w.settled();

		expect(await response.json()).toEqual({ type: 'data', nodes: ['fresh'] });
		expect(await w.store.get(KEY)!.clone().json()).toEqual({ type: 'data', nodes: ['fresh'] });
		expect(w.messages).toEqual([{ type: SERVED_FROM_NETWORK, url: PAGE }]);
	});

	it('stores a complete invalidation (every node requested) under the stripped key', async () => {
		const w = setup(() => Promise.resolve(json({ type: 'data', nodes: ['a', 'b'] })));
		await networkFirst(w.io, w.options('/meals/__data.json?x-sveltekit-invalidated=11'));
		expect(await w.store.get(KEY)!.clone().json()).toEqual({ type: 'data', nodes: ['a', 'b'] });
	});

	it('on a network error returns the cached copy and signals served-from-cache', async () => {
		const w = setup(() => Promise.reject(new TypeError('Failed to fetch')));
		w.store.set(KEY, json({ type: 'data', nodes: ['old'] }));

		const response = await networkFirst(w.io, w.options('/meals/__data.json'));
		await w.settled();

		expect(await response.json()).toEqual({ type: 'data', nodes: ['old'] });
		expect(w.messages).toEqual([{ type: SERVED_FROM_CACHE, url: PAGE }]);
	});

	it('with nothing cached gives Response.error for data and the offline page for navigation', async () => {
		const w = setup(() => Promise.reject(new TypeError('Failed to fetch')));

		const data = await networkFirst(w.io, w.options('/meals/__data.json'));
		expect(data.type).toBe('error');

		const page = await networkFirst(w.io, w.options('/meals', { navigate: true }));
		expect(page.status).toBe(503);
		expect(await page.text()).toBe('offline page');
		const timed = networkFirst(w.io, w.options('/plan', { navigate: true, timeoutMs: 3000 }));
		expect((await timed).status).toBe(503);
		expect(w.messages).toEqual([]);
	});

	it('never times out a data request, however slow the network', async () => {
		const slow = deferred<Response>();
		const w = setup(() => slow.promise);
		w.store.set(KEY, json({ type: 'data', nodes: ['old'] }));

		let done = false;
		const pending = networkFirst(w.io, w.options('/meals/__data.json')).then((r) => {
			done = true;
			return r;
		});
		w.timer.resolve();
		await new Promise((r) => setTimeout(r, 10));
		expect(done).toBe(false);
		expect(w.sleeps).toEqual([]);

		slow.resolve(json({ type: 'data', nodes: ['fresh'] }));
		expect(await (await pending).json()).toEqual({ type: 'data', nodes: ['fresh'] });
	});

	it('returns a navigation that answers before the timeout from the network', async () => {
		const w = setup(() => Promise.resolve(new Response('<html>fresh')));
		w.store.set(`${ORIGIN}/meals`, new Response('<html>old'));

		const response = await networkFirst(
			w.io,
			w.options('/meals', { navigate: true, timeoutMs: 3000 })
		);
		await w.settled();

		expect(await response.text()).toBe('<html>fresh');
		expect(w.sleeps).toEqual([3000]);
		expect(await w.store.get(`${ORIGIN}/meals`)!.clone().text()).toBe('<html>fresh');
		expect(w.messages).toEqual([]);
	});

	it('on a navigation timeout serves the cache, then stores the late response and notifies', async () => {
		const late = deferred<Response>();
		const w = setup(() => late.promise);
		w.store.set(`${ORIGIN}/meals`, new Response('<html>old'));

		const pending = networkFirst(w.io, w.options('/meals', { navigate: true, timeoutMs: 3000 }));
		w.timer.resolve();
		const response = await pending;
		expect(await response.text()).toBe('<html>old');
		expect(w.messages).toEqual([{ type: SERVED_FROM_CACHE, url: PAGE }]);

		late.resolve(new Response('<html>late'));
		await w.settled();
		expect(await w.store.get(`${ORIGIN}/meals`)!.clone().text()).toBe('<html>late');
		expect(w.messages).toEqual([
			{ type: SERVED_FROM_CACHE, url: PAGE },
			{ type: REVALIDATED, updated: true, url: PAGE }
		]);
	});

	it('on a navigation timeout with nothing cached keeps waiting for the network', async () => {
		const late = deferred<Response>();
		const w = setup(() => late.promise);

		const pending = networkFirst(w.io, w.options('/meals', { navigate: true, timeoutMs: 3000 }));
		w.timer.resolve();
		late.resolve(new Response('<html>late'));
		expect(await (await pending).text()).toBe('<html>late');
	});

	it.each([
		['a 401', () => new Response(null, { status: 401 })],
		[
			'a manual redirect to /login',
			() => new Response(null, { status: 303, headers: { location: '/login?redirectTo=%2Fmeals' } })
		],
		['a data redirect to /login', () => json({ type: 'redirect', location: '/login' })],
		[
			'a followed redirect to /login',
			() => {
				const response = new Response('<html>login');
				Object.defineProperty(response, 'redirected', { value: true });
				Object.defineProperty(response, 'url', { value: `${ORIGIN}/login` });
				return response;
			}
		]
	])('stores nothing and clears the data caches on %s', async (_, reply) => {
		const w = setup(() => Promise.resolve(reply()));
		w.store.set(KEY, json({ type: 'data', nodes: ['old'] }));
		w.store.set(`${ORIGIN}/plan`, new Response('<html>plan'));

		await networkFirst(w.io, w.options('/meals/__data.json'));
		await w.settled();

		expect(w.store.size).toBe(0);
		expect(w.io.generation()).toBe(1);
	});

	it('does not store a redirect elsewhere', async () => {
		const w = setup(() => Promise.resolve(json({ type: 'redirect', location: '/meals/other' })));
		await networkFirst(w.io, w.options('/meals/__data.json'));
		expect(w.store.has(KEY)).toBe(false);
		expect(w.io.generation()).toBe(0);
	});

	it('does not store a response whose request started before a clear (logout race)', async () => {
		const slow = deferred<Response>();
		const w = setup(() => slow.promise);

		const pending = networkFirst(w.io, w.options('/meals/__data.json'));
		await w.io.clear();
		slow.resolve(json({ type: 'data', nodes: ['household data'] }));
		await pending;
		await w.settled();

		expect(w.store.size).toBe(0);
	});

	it('does not store a late navigation response after a clear', async () => {
		const late = deferred<Response>();
		const w = setup(() => late.promise);
		w.store.set(`${ORIGIN}/meals`, new Response('<html>old'));

		const pending = networkFirst(w.io, w.options('/meals', { navigate: true, timeoutMs: 3000 }));
		w.timer.resolve();
		await pending;
		await w.io.clear();
		late.resolve(new Response('<html>late'));
		await w.settled();

		expect(w.store.size).toBe(0);
	});

	it('returns a partial response but refreshes the canonical entry from the normalized URL', async () => {
		const full = deferred<Response>();
		const w = setup((request) => {
			const href = typeof request === 'string' ? request : request.url;
			return href.includes('x-sveltekit-invalidated')
				? Promise.resolve(json({ type: 'data', nodes: [{ type: 'skip' }, 'page'] }))
				: full.promise;
		});

		const response = await networkFirst(
			w.io,
			w.options('/meals/__data.json?x-sveltekit-invalidated=01')
		);
		expect(await response.json()).toEqual({ type: 'data', nodes: [{ type: 'skip' }, 'page'] });
		// The partial reply is never stored under the stripped key.
		expect(w.store.has(KEY)).toBe(false);

		full.resolve(json({ type: 'data', nodes: ['layout', 'page'] }));
		await w.settled();
		expect(w.fetched).toEqual([`${KEY}?x-sveltekit-invalidated=01`, KEY]);
		expect(await w.store.get(KEY)!.clone().json()).toEqual({
			type: 'data',
			nodes: ['layout', 'page']
		});
	});

	it('follows an opaque navigation redirect in the background', async () => {
		const w = setup((request) => {
			if (typeof request !== 'string') throw new Error('unexpected');
			if (request === `${ORIGIN}/meals?nav`) {
				const response = new Response(null);
				Object.defineProperty(response, 'type', { value: 'opaqueredirect' });
				Object.defineProperty(response, 'status', { value: 0 });
				return Promise.resolve(response);
			}
			return Promise.resolve(new Response(null, { status: 401 }));
		});
		w.store.set(KEY, json({ type: 'data', nodes: ['old'] }));

		const response = await networkFirst(
			w.io,
			w.options('/meals', { navigate: true, request: `${ORIGIN}/meals?nav` })
		);
		expect(response.type).toBe('opaqueredirect');
		await w.settled();
		expect(w.fetched).toEqual([`${ORIGIN}/meals?nav`, `${ORIGIN}/meals`]);
		expect(w.store.size).toBe(0);
	});
});

describe('networkFirst on a server failure', () => {
	const failures: [string, () => Response][] = [
		...[500, 502, 503].map((status): [string, () => Response] => [
			`a ${status}`,
			() => new Response('proxy page', { status })
		]),
		['a 200 data reply with a 500 error node', () => failedLoad(500)]
	];
	const requests: [string, string, string, Partial<NetworkFirstOptions>][] = [
		['data request', '/meals/__data.json?x-sveltekit-invalidated=11', KEY, {}],
		['page load', '/meals', PAGE, { navigate: true, timeoutMs: 3000 }]
	];
	const cases = requests.flatMap(([kind, path, key, extra]) =>
		failures.map(([name, reply]) => ({ kind, path, key, extra, name, reply }))
	);

	it.each(cases)('$kind, $name: shows the cached copy', async ({ path, key, extra, reply }) => {
		const w = setup(() => Promise.resolve(reply()));
		w.store.set(key, new Response('old copy'));

		const response = await networkFirst(w.io, w.options(path, extra));
		await w.settled();

		expect(await response.text()).toBe('old copy');
		expect(w.messages).toEqual([{ type: SERVED_FROM_CACHE, url: PAGE }]);
		expect(await w.store.get(key)!.clone().text()).toBe('old copy');
		expect(w.fetched).toHaveLength(1);
	});

	it('passes a 404 error node through as fresh, but never stores it', async () => {
		const w = setup(() => Promise.resolve(failedLoad(404)));
		w.store.set(KEY, json({ type: 'data', nodes: ['old'] }));

		const response = await networkFirst(w.io, w.options('/meals/__data.json'));
		await w.settled();

		expect(((await response.json()) as { nodes: unknown[] }).nodes[1]).toMatchObject({
			error: { status: 404 }
		});
		expect(w.messages).toEqual([{ type: SERVED_FROM_NETWORK, url: PAGE }]);
		expect(await w.store.get(KEY)!.clone().json()).toEqual({ type: 'data', nodes: ['old'] });
	});

	it.each([502, 503, 504])('page load, %i, nothing cached: the offline page', async (status) => {
		const w = setup(() => Promise.resolve(new Response('Bad Gateway', { status })));
		const response = await networkFirst(
			w.io,
			w.options('/meals', { navigate: true, timeoutMs: 3000 })
		);
		expect(await response.text()).toBe('offline page');
	});

	it.each([401, 403, 404, 500])('page load, %i, nothing cached: passed through', async (status) => {
		const answer = new Response('app page', { status });
		const w = setup(() => Promise.resolve(answer));
		const response = await networkFirst(
			w.io,
			w.options('/meals', { navigate: true, timeoutMs: 3000 })
		);
		expect(response).toBe(answer);
		expect(w.store.size).toBe(0);
	});

	it('data request, nothing cached: the failure is passed through without a message', async () => {
		const answer = new Response('Bad Gateway', { status: 502 });
		const w = setup(() => Promise.resolve(answer));
		expect(await networkFirst(w.io, w.options('/meals/__data.json'))).toBe(answer);
		await w.settled();
		expect(w.messages).toEqual([]);
	});

	it('a late failure after the navigation timeout posts nothing and keeps the copy', async () => {
		const late = deferred<Response>();
		const w = setup(() => late.promise);
		w.store.set(PAGE, new Response('<html>old'));

		const pending = networkFirst(w.io, w.options('/meals', { navigate: true, timeoutMs: 3000 }));
		w.timer.resolve();
		await pending;
		late.resolve(new Response('Bad Gateway', { status: 502 }));
		await w.settled();

		expect(w.messages).toEqual([{ type: SERVED_FROM_CACHE, url: PAGE }]);
		expect(await w.store.get(PAGE)!.clone().text()).toBe('<html>old');
	});
});

describe('fetchAndStore', () => {
	it('returns null on a network error and keeps the cache', async () => {
		const w = setup(() => Promise.reject(new TypeError('Failed to fetch')));
		w.store.set(KEY, json({ type: 'data', nodes: ['old'] }));
		expect(await fetchAndStore(w.io, KEY)).toBeNull();
		expect(w.store.has(KEY)).toBe(true);
	});

	it('stores a fresh response under the key', async () => {
		const w = setup(() => Promise.resolve(json({ type: 'data', nodes: ['fresh'] })));
		expect((await fetchAndStore(w.io, KEY))?.status).toBe(200);
		expect(await w.store.get(KEY)!.clone().json()).toEqual({ type: 'data', nodes: ['fresh'] });
	});
});
