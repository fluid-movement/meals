/* eslint-disable @typescript-eslint/require-await -- the fake Cache API is async like the real one */
// The worker's promises (README, "Service worker and freshness"), on the real entry file with a fake
// Cache API and network.
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { de } from '#lib/i18n/de.ts';

const ORIGIN = 'https://meal.example';
const [OLDER, OWN, NEWER] = ['100', '200', '300'];

type Event = { request?: Request; respondWith?: unknown; waitUntil: (p: Promise<unknown>) => void };
const listeners = new Map<string, (event: Event) => void>();

vi.mock('$app/service-worker', () => ({
	self: {
		location: { origin: 'https://meal.example' },
		addEventListener: (type: string, listener: () => void) => listeners.set(type, listener),
		skipWaiting: () => Promise.resolve(),
		clients: { claim: () => Promise.resolve() }
	}
}));
vi.mock('$app/manifest', () => ({ immutable: [], assets: [{ path: 'icon.png' }] }));
vi.mock('$app/env', () => ({ version: '200' }));

const stores = new Map<string, Map<string, Response>>();
const keyOf = (key: string | Request) =>
	new URL(key instanceof Request ? key.url : key, ORIGIN).href;
const cacheStorage = {
	open: async (name: string) => {
		const store = stores.get(name) ?? new Map<string, Response>();
		stores.set(name, store);
		return {
			match: async (key: string | Request) => store.get(keyOf(key))?.clone(),
			put: async (key: string, response: Response) => {
				store.delete(keyOf(key));
				store.set(keyOf(key), response);
			},
			delete: async (key: string | Request) => store.delete(keyOf(key)),
			keys: async () => [...store.keys()].map((url) => new Request(url))
		};
	},
	has: async (name: string) => stores.has(name),
	keys: async () => [...stores.keys()],
	delete: async (name: string) => stores.delete(name),
	match: async (key: string, options?: { cacheName: string }) => {
		for (const [name, store] of stores) {
			if (options && options.cacheName !== name) continue;
			const hit = store.get(keyOf(key));
			if (hit) return hit.clone();
		}
	}
};

/** Page requests in the order they were sent; each test answers them itself. */
let sent: { url: string; answer: (response: Response | Error) => void }[] = [];

const html = (text: string, build = OWN, url = '') => {
	const response = new Response(`<!doctype html><html lang="de" data-build="${build}">${text}`, {
		headers: { 'x-sveltekit-page': 'true' }
	});
	Object.defineProperty(response, 'url', { value: ORIGIN + url });
	return response;
};

/** Starts a page load, or the app asking for its page. */
function ask(path: string, navigate = true, method = 'GET') {
	const request = new Request(ORIGIN + path, { method });
	// The Request constructor refuses mode 'navigate'.
	if (navigate) Object.defineProperty(request, 'mode', { value: 'navigate' });
	let response!: Promise<Response>;
	const background: Promise<unknown>[] = [];
	sent = [];
	listeners.get('fetch')!({
		request,
		respondWith: (r: Promise<Response>) => (response = r),
		waitUntil: (p) => background.push(p)
	});
	const { answer } = sent[0]; // the worker always asks the network
	return {
		answered: () => response,
		answer: async (reply: Response | Error) => {
			answer(reply);
			await Promise.all(background);
			return response;
		}
	};
}

const stored = (path: string) =>
	stores
		.get('data-pages')
		?.get(ORIGIN + path)
		?.clone()
		.text();
const files = (build: string) =>
	stores.set(
		`static-${build}`,
		new Map([[`${ORIGIN}/_app/immutable/${build}.js`, new Response(build)]])
	);

beforeAll(async () => {
	vi.stubGlobal('caches', cacheStorage);
	vi.stubGlobal('fetch', (request: Request | string) => {
		return new Promise<Response>((resolve, reject) => {
			const answer = (r: Response | Error) => (r instanceof Error ? reject(r) : resolve(r));
			sent.push({ url: request instanceof Request ? request.url : request, answer });
		});
	});
	await import('./index.ts');
});

beforeEach(() => {
	stores.clear();
	sent = [];
	files(OWN);
});

describe('saving pages', () => {
	it('keeps the newest answer when an older request is answered last', async () => {
		const first = ask('/plan');
		const second = ask('/plan', false);
		await second.answer(html('new'));
		await first.answer(html('old'));
		expect(await stored('/plan')).toContain('new');
	});

	it('does not save a page whose build files are missing; the older copy stays', async () => {
		await ask('/plan').answer(html('styled'));
		await ask('/plan').answer(html('without files', NEWER));
		expect(await stored('/plan')).toContain('styled');
	});

	it('an install that stored no files does not count', async () => {
		stores.set(`static-${NEWER}`, new Map());
		await ask('/plan').answer(html('without files', NEWER));
		expect(stored('/plan')).toBeUndefined();
	});

	it('never saves searches, errors or pages that are not from the app', async () => {
		await ask('/meals?q=lin').answer(html('search'));
		await ask('/plan').answer(new Response('bad gateway', { status: 502 }));
		const portal = new Response('<html>captive portal');
		Object.defineProperty(portal, 'url', { value: `${ORIGIN}/requests` });
		await ask('/requests').answer(portal);
		expect(stores.get('data-pages')?.size ?? 0).toBe(0);
	});

	it('keeps the 50 newest', async () => {
		for (let i = 0; i < 52; i++) await ask(`/meals/m${i}`).answer(html('meal'));
		expect(stores.get('data-pages')!.size).toBe(50);
		expect(stored('/meals/m1')).toBeUndefined();
	});
});

describe('the session', () => {
	beforeEach(() => ask('/plan').answer(html('mine')));

	it('an answer of the login page deletes the copies, also after a redirect', async () => {
		await ask('/meals', false).answer(html('login', OWN, '/login?redirectTo=%2Fmeals'));
		expect(stores.has('data-pages')).toBe(false);
	});

	it.each([
		['the login page', '/login', 'GET'],
		['a logout', '/logout', 'POST']
	])('a page asked for before the answer to %s is not saved', async (_, path, method) => {
		const pending = ask('/meals');
		await ask(path, true, method).answer(html('login', OWN, '/login'));
		await pending.answer(html('mine'));
		expect(stored('/plan')).toBeUndefined();
		expect(stored('/meals')).toBeUndefined();
	});

	it('a page asked for during a logout is not saved', async () => {
		const logout = ask('/logout', true, 'POST');
		const pending = ask('/meals');
		await logout.answer(html('login', OWN, '/login'));
		await pending.answer(html('mine'));
		expect(stored('/meals')).toBeUndefined();
	});

	it('a login page that cannot be reached, a 404 and another redirect delete nothing', async () => {
		await ask('/login').answer(new TypeError('Failed to fetch'));
		await ask('/meals/gone').answer(new Response('', { status: 404 }));
		const redirect = new Response(null);
		Object.defineProperties(redirect, {
			type: { value: 'opaqueredirect' },
			status: { value: 0 },
			ok: { value: false },
			url: { value: `${ORIGIN}/share` }
		});
		await ask('/share').answer(redirect);
		expect(await stored('/plan')).toContain('mine');
	});
});

describe('answering a page load', () => {
	beforeEach(() => ask('/plan').answer(html('saved')));

	it.each([
		['no answer', () => new TypeError('Failed to fetch')],
		['a 500', () => new Response('x', { status: 500 })],
		["a proxy's 404", () => new Response('x', { status: 404 })]
	])('%s: the saved page, marked', async (_, reply) => {
		const response = await ask('/plan').answer(reply());
		expect(await response.text()).toMatch(/<html data-stale.*saved/);
	});

	it('a filtered library falls back to the saved one', async () => {
		await ask('/meals').answer(html('library'));
		vi.spyOn(Response, 'redirect').mockImplementation(
			(url) => new Response(null, { status: 302, headers: { location: String(url) } })
		);
		const response = await ask('/meals?q=lin').answer(new TypeError('Failed to fetch'));
		expect(response.headers.get('location')).toBe('/meals');
		vi.restoreAllMocks();
	});

	it('after 3 s: the saved page', async () => {
		vi.useFakeTimers();
		const load = ask('/plan');
		await vi.advanceTimersByTimeAsync(3000);
		expect(await (await load.answered()).text()).toContain('data-stale');
		vi.useRealTimers();
	});

	it("without a copy: the German offline page, but the app's own errors pass", async () => {
		expect(await (await ask('/tags').answer(new Response('x', { status: 502 }))).text()).toContain(
			de.offline.title
		);
		const error = new Response('app', { status: 500 });
		expect(await ask('/tags').answer(error)).toBe(error);
	});
});

describe('build files', () => {
	it('serves a file of an older build', async () => {
		files(OLDER);
		let response!: Promise<Response>;
		listeners.get('fetch')!({
			request: new Request(`${ORIGIN}/_app/immutable/${OLDER}.js`),
			respondWith: (r: Promise<Response>) => (response = r),
			waitUntil: () => {}
		});
		expect(await (await response).text()).toBe(OLDER);
	});

	it('a takeover drops only older builds that no saved page needs, without a request', async () => {
		files('50');
		files(OLDER);
		files(NEWER);
		await ask('/plan').answer(html('old page', OLDER));
		sent = [];
		const work: Promise<unknown>[] = [];
		listeners.get('activate')!({ waitUntil: (p) => work.push(p) });
		await Promise.all(work);
		expect([...stores.keys()].sort()).toEqual([
			'data-pages',
			'static-100',
			'static-200',
			'static-300'
		]);
		expect(sent).toEqual([]);
	});
});
