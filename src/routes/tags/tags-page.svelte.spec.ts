// A refused name is shown in the form that sent it, and nowhere else.
import { refreshAll } from '$app/navigation';
import { toast } from 'svelte-sonner';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import { de, t } from '#lib/i18n/de.ts';
import { pending } from '#lib/test/forms-stub.ts';
import TagsPage from './+page.svelte';

vi.mock('svelte-sonner', () => ({
	toast: { success: vi.fn(), error: vi.fn(), dismiss: vi.fn(), getActiveToasts: () => [] }
}));
vi.mock('$app/forms', () => import('#lib/test/forms-stub.ts'));
vi.mock('$app/navigation', () => ({ refreshAll: vi.fn() }));

const tag = (id: string, name: string) => ({
	id,
	name,
	category_id: null,
	meal_count: 1,
	archived_count: 0,
	aliases: [] as string[]
});
const data = {
	tags: [tag('t1', 'Scharf'), tag('t2', 'Mild')],
	categories: [],
	suggestions: []
};
const taken = {
	type: 'failure',
	status: 409,
	data: { errors: { name: de.tags.errors.conflict } }
};
const stored = { type: 'success', status: 200, data: { ok: true } };

const dialog = () => page.getByRole('dialog');
const nameField = () => dialog().getByLabelText(de.tags.name, { exact: true });
const conflict = () => page.getByText(de.tags.errors.conflict);
const openRename = (name: string) =>
	page.getByRole('button', { name: t('tags.renameLabel', { name }) }).click();
const save = () => dialog().getByRole('button', { name: de.common.save }).click();

let view: Awaited<ReturnType<typeof render>>;

beforeEach(async () => {
	vi.clearAllMocks();
	pending.length = 0;
	vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
	view = await render(TagsPage, { data, form: null, params: {} } as never);
});
afterEach(() => vi.unstubAllGlobals());

it('shows a taken name in its dialog; corrected and saved, the next dialog is clean', async () => {
	await openRename('Scharf');
	await nameField().fill('Mild');
	await save();
	await pending[0].answer(taken);
	await expect.element(dialog().getByText(de.tags.errors.conflict)).toBeVisible();
	await expect.element(nameField()).toHaveValue('Mild');
	expect(toast.error).not.toHaveBeenCalled();

	await nameField().fill('Feurig');
	await save();
	await pending[1].answer(stored);
	await expect.element(dialog()).not.toBeInTheDocument();

	await openRename('Mild');
	await expect.element(nameField()).toHaveValue('Mild');
	await expect.element(conflict()).not.toBeInTheDocument();
});

it('keeps a late refusal out of the next dialog', async () => {
	await openRename('Scharf');
	await save();
	await page.getByRole('button', { name: de.common.close }).click();
	await expect.element(dialog()).not.toBeInTheDocument();
	await openRename('Mild');
	await pending[0].answer(taken);
	expect(toast.error).toHaveBeenCalledExactlyOnceWith(de.tags.errors.conflict);
	await expect.element(nameField()).toHaveValue('Mild');
	await expect.element(conflict()).not.toBeInTheDocument();
});

it('empties the field of a stored category and keeps a refused one', async () => {
	const field = page.getByLabelText(de.tags.newCategory);
	const create = page.getByRole('button', { name: de.tags.createCategory });
	await field.fill('Küche');
	await create.click();
	await pending[0].answer({ ...taken, data: { errors: { name: de.tags.errors.blank } } });
	await expect.element(page.getByText(de.tags.errors.blank)).toBeVisible();
	await expect.element(field).toHaveValue('Küche');
	await create.click();
	await pending[1].answer(stored);
	await expect.element(field).toHaveValue('');
	await expect.element(page.getByText(de.tags.errors.blank)).not.toBeInTheDocument();
});

it('keeps the focus on the rename button when the new name moves its row', async () => {
	let answer: (response: Response) => void = () => {};
	vi.stubGlobal('fetch', () => new Promise<Response>((resolve) => (answer = resolve)));
	const sorted = { ...data, tags: [tag('t2', 'Mild'), tag('t1', 'Zzz')] };
	const start = { ...data, tags: [tag('t1', 'Italienisch'), tag('t2', 'Mild')] };
	vi.mocked(refreshAll).mockImplementationOnce(() => view.rerender({ data: sorted } as never));
	await view.rerender({ data: start } as never);

	await openRename('Italienisch');
	await nameField().fill('Zzz');
	await userEvent.keyboard('{Enter}');
	await vi.waitFor(() => expect(pending).toHaveLength(1));
	const settled = pending[0].answer(stored);
	await expect.element(dialog()).not.toBeInTheDocument();
	const button = (name: string) =>
		page.getByRole('button', { name: t('tags.renameLabel', { name }) });
	await expect.element(button('Italienisch')).toHaveFocus();

	answer(Response.json({ type: 'data', nodes: [] }));
	await settled;
	await expect.element(button('Zzz')).toHaveFocus();
});

/** Saves "Scharf" into a category; the refresh that moves its row waits for `arrive`. */
async function moveScharf() {
	let answer: (response: Response) => void = () => {};
	vi.stubGlobal('fetch', () => new Promise<Response>((resolve) => (answer = resolve)));
	const categories = [{ id: 'c1', name: 'Küche' }];
	const moved = () => ({ ...tag('t1', 'Scharf'), category_id: 'c1' });
	const after = () => ({ ...data, categories, tags: [moved(), tag('t2', 'Mild')] });
	vi.mocked(refreshAll).mockImplementationOnce(() => view.rerender({ data: after() } as never));
	await view.rerender({ data: { ...data, categories } } as never);

	await openRename('Scharf');
	await dialog().getByLabelText(de.tags.category).click();
	await page.getByRole('option', { name: 'Küche' }).click();
	await save();
	await vi.waitFor(() => expect(pending).toHaveLength(1));
	const settled = pending[0].answer(stored);
	return {
		button: page.getByRole('button', { name: t('tags.renameLabel', { name: 'Scharf' }) }),
		arrive: async () => {
			answer(Response.json({ type: 'data', nodes: [] }));
			await settled;
		},
		/** A later refresh: the same data in new objects. */
		again: () => view.rerender({ data: after() } as never)
	};
}
const categoryField = () => page.getByLabelText(de.tags.newCategory);

// The dialog's own focus return and the refresh that moves the row come in either order.
for (const refreshed of ['before', 'after'] as const) {
	it(`focuses the edit button in the new category once, refreshed ${refreshed} the dialog closed`, async () => {
		const { button, arrive, again } = await moveScharf();
		if (refreshed === 'after') {
			await expect.element(dialog()).not.toBeInTheDocument();
			await expect.element(button).toHaveFocus();
		}
		await arrive();
		await expect.element(dialog()).not.toBeInTheDocument();
		await expect.element(button).toHaveFocus();

		await categoryField().click();
		await again();
		await expect.element(categoryField()).toHaveFocus();
	});
}

it('leaves the focus where the user went before a slow refresh moved the row', async () => {
	const { arrive, again } = await moveScharf();
	await expect.element(dialog()).not.toBeInTheDocument();
	await categoryField().click();
	await arrive();
	await expect.element(page.getByRole('heading', { name: 'Küche' })).toBeVisible();
	await expect.element(categoryField()).toHaveFocus();
	await again();
	await expect.element(categoryField()).toHaveFocus();
});

/** A close animation that lasts longer than the test, so a closing dialog stays to be read. */
function holdClosingDialog() {
	const style = document.head.appendChild(document.createElement('style'));
	style.textContent = `@keyframes hold { to { opacity: 0.99 } }
		[data-slot='dialog-content'][data-state='closed'] { animation: hold 60s }`;
	return () => style.remove();
}
const refresh = (tags: ReturnType<typeof tag>[]) =>
	view.rerender({ data: { ...data, tags } } as never);

it('keeps typed text through a refresh, and its content while it closes after a delete', async () => {
	const release = holdClosingDialog();
	await openRename('Scharf');
	await nameField().fill('Feurig');
	await refresh([tag('t1', 'Pikant'), tag('t2', 'Mild')]);
	await expect.element(nameField()).toHaveValue('Feurig');

	await refresh([tag('t2', 'Mild')]);
	await vi.waitFor(() => expect(toast.error).toHaveBeenCalledWith(de.tags.errors.notFound));
	await expect.element(dialog()).toHaveAttribute('data-state', 'closed');
	await expect.element(dialog().getByText(de.tags.rename, { exact: true })).toBeVisible();
	await expect.element(nameField()).toHaveValue('Feurig');
	release();
});

it('keeps both names of a merge while it closes after the merged tag is gone', async () => {
	const release = holdClosingDialog();
	const text = t('tags.mergeText', { source: 'Scharf', target: 'Mild' });
	await page.getByRole('button', { name: t('tags.mergeLabel', { name: 'Scharf' }) }).click();
	await dialog().getByRole('button', { name: de.tags.merge, exact: true }).click();
	await pending[0].answer(stored);
	await refresh([tag('t2', 'Mild')]);
	await expect.element(dialog()).toHaveAttribute('data-state', 'closed');
	await expect.element(dialog().getByText(text)).toBeVisible();
	await expect.element(dialog().getByText(t('tags.mergeAffected', { n: 1 }))).toBeVisible();
	release();
});

it('links a tag to the library, to the archive if it has only archived meals', async () => {
	await view.rerender({
		data: {
			...data,
			categories: [{ id: 'c1', name: 'Küche' }],
			tags: [
				{ ...tag('a', 'Alt'), meal_count: 2, archived_count: 2 },
				{ ...tag('g', 'Gemischt'), meal_count: 4, archived_count: 1, category_id: 'c1' },
				{ ...tag('l', 'Leer'), meal_count: 0 }
			]
		}
	} as never);
	const link = (name: string) => page.getByRole('link', { name: new RegExp(`^${name}`) });
	await expect.element(link('Gemischt')).toHaveAttribute('href', '/meals?inc=g');
	const both = `${t('tags.mealCount', { n: 3 })} · ${t('tags.archivedCount', { n: 1 })}`;
	await expect.element(link('Gemischt')).toHaveTextContent(`Gemischt ${both}`);
	await expect.element(link('Alt')).toHaveAttribute('href', '/meals?inc=a&archived=1');
	await expect.element(link('Alt')).toHaveTextContent(`Alt ${t('tags.archivedCount', { n: 2 })}`);
	await expect.element(page.getByText('Leer', { exact: true })).toBeVisible();
	await expect.element(link('Leer')).not.toBeInTheDocument();
	// Category by category, those without one last.
	const headings = [...document.querySelectorAll('h2')].map((h) => h.textContent?.trim());
	expect(headings.slice(0, 2)).toEqual(['Küche', de.tags.picker.uncategorized]);
});
