import { describe, expect, it } from 'vitest';
import { REVALIDATED, SERVED_FROM_CACHE, SERVED_FROM_NETWORK } from './messages';
import { createPageFreshness } from './page-freshness';

const ORIGIN = 'https://meal.example';
const PLAN = `${ORIGIN}/plan`;
const SEARCH = `${ORIGIN}/search?q=a`;

const json = (body: unknown) =>
	new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
const errorNode = (status: number) =>
	json({ type: 'data', nodes: [null, { type: 'error', error: { status, message: 'x' } }] });

/** An open page with a scripted server; `banner` is what the layout would show. */
function setup(href: string, server: () => Promise<Response> = () => Promise.resolve(json({}))) {
	const state = { href, server, reloads: 0, fetched: [] as string[], stale: new Set<string>() };
	const freshness = createPageFreshness({
		currentUrl: () => state.href,
		fetch: (url) => {
			state.fetched.push(url);
			return state.server();
		},
		onStale: (pages) => (state.stale = new Set(pages)),
		reload: () => state.reloads++
	});
	return { state, freshness, banner: () => state.stale.has(state.href) };
}

describe('refresh (the page asks the server itself)', () => {
	it.each<[string, () => Promise<Response>]>([
		['a 500', () => Promise.resolve(new Response('x', { status: 500 }))],
		['a 502', () => Promise.resolve(new Response('x', { status: 502 }))],
		['a 500 error node', () => Promise.resolve(errorNode(500))],
		['a network error', () => Promise.reject(new TypeError('Failed to fetch'))]
	])(
		'%s: the page stays and the banner shows, until a later refresh succeeds',
		async (_, server) => {
			const { state, freshness, banner } = setup(SEARCH, server);
			await freshness.refresh();
			expect(state.fetched).toEqual([`${ORIGIN}/search/__data.json?q=a`]);
			expect(state.reloads).toBe(0);
			expect(banner()).toBe(true);

			state.server = () => Promise.resolve(json({ type: 'data', nodes: [] }));
			await freshness.refresh();
			expect(state.reloads).toBe(1);
			expect(banner()).toBe(false);
		}
	);

	it.each<[string, () => Response]>([
		['a healthy answer', () => json({ type: 'data', nodes: [] })],
		['a login redirect', () => json({ type: 'redirect', location: '/login' })],
		['a 404', () => new Response('x', { status: 404 })],
		['a 404 error node', () => errorNode(404)]
	])('%s: reloads the data', async (_, reply) => {
		const { state, freshness, banner } = setup(SEARCH, () => Promise.resolve(reply()));
		await freshness.refresh();
		expect(state.reloads).toBe(1);
		expect(banner()).toBe(false);
	});

	it.each([
		['success', () => json({})],
		['failure', () => new Response('x', { status: 500 })]
	])('ignores a %s that arrives after the user navigated away', async (_, reply) => {
		let answer!: (response: Response) => void;
		const { state, freshness } = setup(SEARCH, () => new Promise((r) => (answer = r)));
		const pending = freshness.refresh();
		state.href = `${ORIGIN}/meals/new`;
		freshness.navigated(false);
		answer(reply());
		await pending;
		expect(state.reloads).toBe(0);
		expect(state.stale.size).toBe(0);
	});

	it('ignores an older check that fails after a newer one succeeded', async () => {
		const answers: ((response: Response) => void)[] = [];
		const { state, freshness, banner } = setup(SEARCH, () => new Promise((r) => answers.push(r)));
		const older = freshness.refresh();
		const newer = freshness.refresh();
		answers[1](json({}));
		await newer;
		answers[0](new Response('x', { status: 500 }));
		await older;
		expect(state.reloads).toBe(1);
		expect(banner()).toBe(false);
	});
});

describe('receive', () => {
	it('a revalidation of the open page reloads it, a failed one shows the banner', () => {
		const { state, freshness, banner } = setup(PLAN);
		freshness.receive({ type: REVALIDATED, updated: false, url: PLAN });
		expect([state.reloads, banner()]).toEqual([0, true]);
		freshness.receive({ type: REVALIDATED, updated: true, url: PLAN });
		expect([state.reloads, banner()]).toEqual([1, false]);
	});

	it('messages about another page neither reload the open page nor change its banner', () => {
		const { state, freshness, banner } = setup(PLAN);
		const other = `${ORIGIN}/meals`;
		freshness.receive({ type: SERVED_FROM_CACHE, url: other });
		freshness.receive({ type: REVALIDATED, updated: false, url: other });
		expect(banner()).toBe(false);

		freshness.receive({ type: SERVED_FROM_CACHE, url: PLAN });
		freshness.receive({ type: SERVED_FROM_NETWORK, url: other });
		freshness.receive({ type: REVALIDATED, updated: true, url: other });
		expect(banner()).toBe(true);
		expect(state.reloads).toBe(0);
	});

	it('keeps a message that arrives before the navigation it belongs to has finished', () => {
		const { state, freshness, banner } = setup(PLAN);
		const meals = `${ORIGIN}/meals`;
		freshness.receive({ type: SERVED_FROM_CACHE, url: `${meals}/__data.json` });
		state.href = meals;
		freshness.navigated(true);
		expect(banner()).toBe(true);
	});

	it('a message without a URL (an older worker) is about the open page', () => {
		const { state, freshness, banner } = setup(PLAN);
		freshness.receive({ type: SERVED_FROM_CACHE });
		expect(banner()).toBe(true);
		freshness.receive({ type: REVALIDATED, updated: true });
		expect([state.reloads, banner()]).toEqual([1, false]);
	});
});

describe('navigated', () => {
	it('clears the banner of a page the worker does not answer for, and only then', async () => {
		const { freshness, banner } = setup(SEARCH, () => Promise.reject(new TypeError('offline')));
		await freshness.refresh();
		freshness.navigated(true);
		expect(banner()).toBe(true);
		freshness.navigated(false);
		expect(banner()).toBe(false);
	});
});
