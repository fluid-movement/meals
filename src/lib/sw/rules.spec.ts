import { describe, expect, it } from 'vitest';
import { cacheKey, isCacheableRequest, isStorableResponse, shouldClearOnResponse } from './rules';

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
