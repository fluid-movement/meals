import { describe, expect, it } from 'vitest';
import {
	NAVIGATION_TIMEOUT_MS,
	cacheKey,
	dataUrl,
	isCacheableRequest,
	isCompleteDataRequest,
	isFocusRefreshed,
	isServerFailure,
	isStorableResponse,
	pageKey,
	shouldClearOnResponse,
	strategyFor
} from './rules';

const ORIGIN = 'https://meal.example';
const url = (path: string) => new URL(path, ORIGIN);

/** A Response as fetch returns it after following redirects (constructor cannot set these). */
function followed(response: Response, finalUrl: string): Response {
	Object.defineProperty(response, 'redirected', { value: true });
	Object.defineProperty(response, 'url', { value: finalUrl });
	return response;
}

const json = (body: unknown) =>
	new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

describe('isCacheableRequest', () => {
	it.each([
		'/meals',
		'/meals?q=pasta',
		'/meals/abc123',
		'/plan',
		'/plan?week=2026-12-21',
		'/requests',
		'/meals/__data.json',
		'/meals/abc123/__data.json?x-sveltekit-invalidated=01',
		'/plan/__data.json?week=2026-12-21',
		'/requests/__data.json'
	])('caches GET %s', (path) => {
		expect(isCacheableRequest(url(path), 'GET', ORIGIN)).toBe(true);
	});

	it.each([
		'/',
		'/__data.json',
		'/api/auth/get-session',
		'/api/meals',
		'/share?url=https%3A%2F%2Fx.example',
		'/share/__data.json',
		'/login',
		'/login/__data.json',
		'/logout',
		'/settings/data/export',
		'/settings/data/export?kind=backup',
		'/meals/new',
		'/meals/new/__data.json',
		'/meals/abc123/edit',
		'/plan/2026-12-21',
		'/search',
		'/tags',
		'/stats',
		'/surprise',
		'/service-worker.js'
	])('never caches %s', (path) => {
		expect(isCacheableRequest(url(path), 'GET', ORIGIN)).toBe(false);
	});

	it('caches only GET', () => {
		for (const method of ['POST', 'PUT', 'DELETE', 'HEAD']) {
			expect(isCacheableRequest(url('/meals'), method, ORIGIN)).toBe(false);
		}
	});

	it('caches only same-origin requests', () => {
		expect(isCacheableRequest(new URL('https://evil.example/meals'), 'GET', ORIGIN)).toBe(false);
	});
});

describe('isFocusRefreshed', () => {
	it.each([
		'/plan',
		'/plan?week=2026-12-21',
		'/plan/2026-12-21',
		'/meals',
		'/meals/abc123',
		'/requests',
		'/search?q=pasta',
		'/tags',
		'/stats'
	])('refreshes %s on focus', (path) => {
		expect(isFocusRefreshed(url(path))).toBe(true);
	});

	it.each(['/meals/new', '/meals/abc123/edit', '/settings/data', '/login', '/surprise', '/'])(
		'never refreshes %s',
		(path) => {
			expect(isFocusRefreshed(url(path))).toBe(false);
		}
	);
});

describe('pageKey and dataUrl', () => {
	it('gives a page and its data request the same key', () => {
		const page = `${ORIGIN}/plan?week=2026-12-21`;
		expect(pageKey(url('/plan?week=2026-12-21#top'))).toBe(page);
		expect(pageKey(url('/plan/__data.json?week=2026-12-21&x-sveltekit-invalidated=01'))).toBe(page);
		expect(pageKey(url('/__data.json'))).toBe(`${ORIGIN}/`);
	});

	it('requests the complete data of a page', () => {
		expect(dataUrl(url('/search?q=a#x')).href).toBe(`${ORIGIN}/search/__data.json?q=a`);
		expect(dataUrl(url('/')).href).toBe(`${ORIGIN}/__data.json`);
	});
});

describe('isServerFailure', () => {
	const nodes = (...list: unknown[]) => json({ type: 'data', nodes: list });
	const errorNode = (status: number) => ({ type: 'error', error: { status, message: 'x' } });

	it.each([500, 502, 503, 504, 599])('status %i is a failure', async (status) => {
		expect(await isServerFailure(new Response('x', { status }))).toBe(true);
	});

	it.each([200, 303, 401, 404])('status %i is an answer', async (status) => {
		expect(await isServerFailure(new Response('x', { status }))).toBe(false);
	});

	it('reads the status under node.error, next to null and skipped nodes', async () => {
		expect(await isServerFailure(nodes(null, { type: 'skip' }, errorNode(500)))).toBe(true);
		expect(await isServerFailure(nodes(null, errorNode(404)))).toBe(false);
		expect(await isServerFailure(nodes(null, { type: 'data', data: [] }))).toBe(false);
	});

	it('leaves the body readable and still knows the reply afterwards', async () => {
		const response = nodes(errorNode(503));
		expect(await isStorableResponse(response)).toBe(false);
		await response.text();
		expect(await isServerFailure(response)).toBe(true);
	});
});

describe('cacheKey', () => {
	it('drops SvelteKit internal params and the hash, keeps meaningful ones', () => {
		expect(cacheKey(url('/plan/__data.json?week=2026-12-21&x-sveltekit-invalidated=01#top'))).toBe(
			`${ORIGIN}/plan/__data.json?week=2026-12-21`
		);
		expect(cacheKey(url('/meals/__data.json?x-sveltekit-invalidated=1'))).toBe(
			`${ORIGIN}/meals/__data.json`
		);
	});

	it('is stable regardless of parameter order', () => {
		expect(cacheKey(url('/meals?b=2&a=1'))).toBe(cacheKey(url('/meals?a=1&b=2')));
	});
});

describe('isStorableResponse', () => {
	it('stores a plain 200', async () => {
		expect(await isStorableResponse(new Response('<html>'))).toBe(true);
		expect(await isStorableResponse(json({ type: 'data', nodes: [] }))).toBe(true);
	});

	it.each([201, 204, 301, 303, 401, 404, 500])('does not store status %i', async (status) => {
		const body = status === 204 ? null : 'x';
		expect(await isStorableResponse(new Response(body, { status }))).toBe(false);
	});

	it('does not store a redirected response', async () => {
		const response = followed(new Response('<html>'), `${ORIGIN}/meals`);
		expect(await isStorableResponse(response)).toBe(false);
	});

	it('does not store a SvelteKit data redirect', async () => {
		const response = json({ type: 'redirect', status: 303, location: '/login?redirectTo=%2Fplan' });
		expect(await isStorableResponse(response)).toBe(false);
	});
});

describe('isStorableResponse with error nodes', () => {
	it.each([404, 500])('does not store a data reply with a %i node', async (status) => {
		const node = { type: 'error', error: { status, message: 'x' } };
		expect(await isStorableResponse(json({ type: 'data', nodes: [null, node] }))).toBe(false);
	});
});

describe('shouldClearOnResponse', () => {
	it('clears on 401', async () => {
		expect(await shouldClearOnResponse(new Response(null, { status: 401 }))).toBe(true);
	});

	it('clears when a followed redirect landed on /login', async () => {
		const response = followed(new Response('<html>'), `${ORIGIN}/login?redirectTo=%2Fmeals`);
		expect(await shouldClearOnResponse(response)).toBe(true);
	});

	it('clears on a manual redirect to /login', async () => {
		const response = new Response(null, {
			status: 303,
			headers: { location: '/login?redirectTo=%2Fplan' }
		});
		expect(await shouldClearOnResponse(response)).toBe(true);
	});

	it('clears on a SvelteKit data redirect to /login', async () => {
		const response = json({ type: 'redirect', status: 303, location: '/login?redirectTo=%2Fplan' });
		expect(await shouldClearOnResponse(response)).toBe(true);
	});

	it('keeps caches on ordinary responses and redirects elsewhere', async () => {
		expect(await shouldClearOnResponse(new Response('<html>'))).toBe(false);
		expect(await shouldClearOnResponse(json({ type: 'data', nodes: [] }))).toBe(false);
		expect(await shouldClearOnResponse(new Response('x', { status: 500 }))).toBe(false);
		expect(
			await shouldClearOnResponse(followed(new Response('<html>'), `${ORIGIN}/meals/abc`))
		).toBe(false);
		expect(
			await shouldClearOnResponse(json({ type: 'redirect', status: 303, location: '/meals' }))
		).toBe(false);
	});
});

describe('strategyFor', () => {
	const precached = new Set(['/_app/immutable/entry/start.abc.js', '/manifest.webmanifest']);
	const strategy = (path: string, mode: RequestMode = 'cors', method = 'GET', origin = ORIGIN) =>
		strategyFor({ url: new URL(path, origin), method, mode }, ORIGIN, precached);

	it.each([
		'/meals/__data.json',
		'/meals/__data.json?x-sveltekit-invalidated=01',
		'/meals/__data.json?x-sveltekit-invalidated=11',
		'/meals/abc123/__data.json',
		'/meals/abc123/__data.json?x-sveltekit-invalidated=001',
		'/plan/__data.json?week=2026-12-21',
		'/plan/__data.json?x-sveltekit-invalidated=01',
		'/requests/__data.json',
		'/requests/__data.json?x-sveltekit-invalidated=11'
	])('data request %s: network-first without a timeout', (path) => {
		expect(strategy(path)).toEqual({ kind: 'network-first', timeoutMs: null });
	});

	it.each(['/meals', '/meals/abc123', '/plan', '/plan?week=2026-12-21', '/requests'])(
		'page load %s: network-first with the navigation timeout',
		(path) => {
			expect(strategy(path, 'navigate')).toEqual({
				kind: 'network-first',
				timeoutMs: NAVIGATION_TIMEOUT_MS
			});
			expect(NAVIGATION_TIMEOUT_MS).toBe(3000);
		}
	);

	it('precached files: cache-first', () => {
		expect(strategy('/_app/immutable/entry/start.abc.js')).toEqual({ kind: 'cache-first' });
		expect(strategy('/manifest.webmanifest')).toEqual({ kind: 'cache-first' });
	});

	it.each(['/', '/tags', '/meals/new', '/settings/data', '/login'])(
		'other page load %s: network with the offline page as fallback',
		(path) => {
			expect(strategy(path, 'navigate')).toEqual({ kind: 'offline-fallback' });
		}
	);

	it('leaves everything else alone', () => {
		for (const path of ['/api/metadata', '/tags/__data.json', '/settings/data/export', '/x.png']) {
			expect(strategy(path)).toEqual({ kind: 'passthrough' });
		}
		expect(strategy('/meals/__data.json', 'cors', 'POST')).toEqual({ kind: 'passthrough' });
		expect(strategy('/meals', 'navigate', 'POST')).toEqual({ kind: 'passthrough' });
		expect(strategy('/meals', 'navigate', 'GET', 'https://evil.example')).toEqual({
			kind: 'passthrough'
		});
	});
});

describe('isCompleteDataRequest', () => {
	it('is complete without a mask or with every node requested', () => {
		expect(isCompleteDataRequest(url('/meals/__data.json'))).toBe(true);
		expect(isCompleteDataRequest(url('/meals/__data.json?x-sveltekit-invalidated=11'))).toBe(true);
		expect(isCompleteDataRequest(url('/meals/x/__data.json?x-sveltekit-invalidated=111'))).toBe(
			true
		);
	});

	it('is partial when a node is skipped', () => {
		expect(isCompleteDataRequest(url('/meals/__data.json?x-sveltekit-invalidated=01'))).toBe(false);
		expect(isCompleteDataRequest(url('/meals/__data.json?x-sveltekit-invalidated=10'))).toBe(false);
		expect(isCompleteDataRequest(url('/meals/__data.json?x-sveltekit-invalidated='))).toBe(false);
	});
});
