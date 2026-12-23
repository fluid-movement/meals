// The refresh after a change, seen through a heart: whatever a slow navigation has read before the
// change was stored, the heart ends with what is stored.
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import LikeButton from '#lib/components/meals/like-button.svelte';
import { t } from '#lib/i18n/de.ts';
import { pending } from '#lib/test/forms-stub.ts';
import { refreshPage } from './client.svelte.ts';

const kit = vi.hoisted(() => ({
	navigating: { complete: null as Promise<void> | null },
	refreshAll: vi.fn<() => Promise<void>>()
}));
vi.mock('svelte-sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), dismiss: vi.fn() } }));
vi.mock('$app/forms', () => import('#lib/test/forms-stub.ts'));
vi.mock('$app/state', () => ({ navigating: kit.navigating, updated: { current: false } }));
vi.mock('$app/navigation', () => ({ refreshAll: kit.refreshAll }));

const start = location.href;
const heart = page.getByRole('button', { name: t('meals.like', { name: 'Linsensuppe' }) });
type Data = { path: string; liked: boolean };

/** What the server has stored; its data answers say it as it was when they were asked for. */
let stored = false;
/** Holds the server's data answers back while set. */
let hold: Promise<void> | null = null;
let asked: string[] = [];

/** The heart as the page shows it: new data only for the address that is open. */
async function openPage() {
	const view = await render(LikeButton, { mealId: 'm1', name: 'Linsensuppe', liked: stored });
	const show = async (data: Data) => {
		if (data.path === location.pathname) await view.rerender({ liked: data.liked });
	};
	// Like SvelteKit, refreshAll asks for the open page's data itself, through window.fetch.
	kit.refreshAll.mockImplementation(async () => {
		const answer = await window.fetch(`${location.pathname}/__data.json?x-sveltekit-invalidated=1`);
		const [node] = ((await answer.json()) as { nodes: { data: Data }[] }).nodes;
		await show(node.data);
	});
	return show;
}

async function tapAndStore() {
	await heart.click();
	stored = pending[0].formData.get('liked') === '1';
	const settled = pending[0].answer({ type: 'success', status: 200, data: {} });
	return { settled };
}

beforeEach(() => {
	vi.clearAllMocks();
	pending.length = 0;
	stored = false;
	hold = null;
	asked = [];
	kit.navigating.complete = null;
	history.replaceState(null, '', '/meals');
	vi.stubGlobal('fetch', async (input: string | URL) => {
		const { pathname } = new URL(input, location.origin);
		asked.push(pathname);
		const data: Data = { path: pathname.replace('/__data.json', ''), liked: stored };
		await hold;
		return Response.json({ type: 'data', nodes: [{ type: 'data', data }] });
	});
});
afterEach(() => {
	vi.unstubAllGlobals();
	history.replaceState(null, '', start);
});

it('waits for a navigation under way, which may have read its data before the change', async () => {
	const show = await openPage();
	let arrive = () => {};
	kit.navigating.complete = new Promise((resolve) => (arrive = resolve));
	const old: Data = { path: '/requests', liked: stored };
	const { settled } = await tapAndStore();
	await new Promise((r) => setTimeout(r, 50));
	expect(asked).toEqual([]);

	history.replaceState(null, '', '/requests');
	await show(old);
	kit.navigating.complete = null;
	arrive();
	await settled;
	await expect.element(heart).toHaveAttribute('aria-pressed', 'true');
	expect(asked).toEqual(['/requests/__data.json']);
});

it('starts again when the address changed while it asked', async () => {
	const show = await openPage();
	// Data preloaded on hover, before the tap on the heart.
	const old: Data = { path: '/requests', liked: stored };
	let release = () => {};
	hold = new Promise((resolve) => (release = resolve));
	const { settled } = await tapAndStore();
	await vi.waitFor(() => expect(asked).toEqual(['/meals/__data.json']));

	history.replaceState(null, '', '/requests');
	await show(old);
	release();
	await settled;
	expect(asked).toEqual(['/meals/__data.json', '/requests/__data.json']);
	await expect.element(heart).toHaveAttribute('aria-pressed', 'true');
	// The heart no longer covers the data: a later change by the partner shows.
	stored = false;
	await refreshPage();
	await expect.element(heart).toHaveAttribute('aria-pressed', 'false');
});
