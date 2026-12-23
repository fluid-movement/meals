// The dialogs of the cookbooks: a refused title stays in its form, a deleted book closes it.
import { toast } from 'svelte-sonner';
import { beforeEach, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { de, t } from '#lib/i18n/de.ts';
import { pending } from '#lib/test/forms-stub.ts';
import SourcesPage from './+page.svelte';

vi.mock('svelte-sonner', () => ({
	toast: { success: vi.fn(), error: vi.fn(), dismiss: vi.fn(), getActiveToasts: () => [] }
}));
vi.mock('$app/forms', () => import('#lib/test/forms-stub.ts'));
vi.mock('$app/navigation', () => ({ refreshAll: vi.fn() }));

const book = (id: string, title: string, meal_count = 0, archived_count = 0) => ({
	id,
	title,
	author: null,
	meal_count,
	archived_count
});
const s = de.sources;
const dialog = () => page.getByRole('dialog');
const show = (books: ReturnType<typeof book>[]) =>
	render(SourcesPage, { data: { books, websites: [] }, form: null, params: {} } as never);

beforeEach(() => {
	vi.clearAllMocks();
	pending.length = 0;
});

it('shows a taken title in the form and keeps what was typed', async () => {
	await show([]);
	await page.getByRole('button', { name: s.newBook }).click();
	const title = dialog().getByLabelText(s.bookTitle);
	await title.fill('Ofen');
	await dialog().getByRole('button', { name: s.createBook }).click();
	await pending[0].answer({
		type: 'failure',
		status: 409,
		data: { errors: { title: s.errors.conflict } }
	});
	await expect.element(dialog().getByText(s.errors.conflict)).toBeVisible();
	await expect.element(title).toHaveValue('Ofen');
	expect(toast.error).not.toHaveBeenCalled();
});

it('closes the dialog of a book that the partner deleted, but not the one of a new book', async () => {
	const view = await show([book('b1', 'Ofen')]);
	const refresh = () => view.rerender({ data: { books: [], websites: [] } } as never);
	await page.getByRole('button', { name: t('sources.editLabel', { name: 'Ofen' }) }).click();
	await refresh();
	await expect.element(dialog()).not.toBeInTheDocument();
	expect(toast.error).toHaveBeenCalledExactlyOnceWith(s.errors.notFound);

	await page.getByRole('button', { name: s.newBook }).click();
	await refresh();
	await expect.element(dialog()).toBeVisible();
});

it('counts the archived meals too before a book is deleted', async () => {
	await show([book('b1', 'Ofen', 2, 1)]);
	await expect.element(page.getByText(t('sources.mealCount', { n: 2 }))).toBeVisible();
	await page.getByRole('button', { name: t('sources.deleteLabel', { name: 'Ofen' }) }).click();
	const text = `${t('sources.deleteText', { name: 'Ofen', n: 3 })} ${t('sources.deleteArchived', { n: 1 })}`;
	await expect.element(dialog().getByText(text)).toBeVisible();
});
