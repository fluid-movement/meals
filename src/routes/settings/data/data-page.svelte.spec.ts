// A file that can no longer be read is told apart from a failing network.
import { toast } from 'svelte-sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { de, t } from '#lib/i18n/de.ts';
import type { ImportReport, MealRowReport } from '#lib/server/import.ts';
import DataPage from './+page.svelte';

vi.mock('svelte-sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), dismiss: vi.fn() } }));

const fetchMock = vi.fn((): Promise<Response> => Promise.reject(new TypeError('Failed to fetch')));

/** Puts a file into the hidden input, as the browser's picker would. */
function pick(file: File) {
	const input = document.querySelector<HTMLInputElement>('#import-file')!;
	const list = new DataTransfer();
	list.items.add(file);
	input.files = list.files;
	// The list hands back the same object, so an overridden method stays.
	input.dispatchEvent(new Event('change', { bubbles: true }));
}

describe('import page file', () => {
	beforeEach(async () => {
		vi.clearAllMocks();
		vi.stubGlobal('fetch', fetchMock);
		await render(DataPage);
	});
	afterEach(() => vi.unstubAllGlobals());

	it('asks to choose an unreadable file again and clears the selection', async () => {
		const file = new File(['{}'], 'meals.json', { type: 'application/json' });
		file.arrayBuffer = () => Promise.reject(new DOMException('changed', 'NotReadableError'));
		pick(file);
		await vi.waitFor(() =>
			expect(toast.error).toHaveBeenCalledExactlyOnceWith(de.data.errors.unreadable)
		);
		await expect.element(page.getByText(de.data.noFileChosen)).toBeVisible();
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('names a network failure and keeps the file', async () => {
		pick(new File(['{}'], 'meals.json', { type: 'application/json' }));
		await vi.waitFor(() => expect(toast.error).toHaveBeenCalledExactlyOnceWith(de.errors.network));
		await expect.element(page.getByText('meals.json')).toBeVisible();
	});

	it('says that a matched meal is archived and that another one has the same link', async () => {
		const row = (index: number, name: string, match: MealRowReport['match']): MealRowReport => ({
			index,
			name,
			match,
			status: 'conflict',
			action: 'skip',
			conflicts: []
		});
		const report: ImportReport = {
			ok: true,
			kind: 'meals',
			mode: 'skip',
			dryRun: true,
			applied: false,
			error: null,
			errors: [],
			newTags: [],
			newBooks: [],
			backup: null,
			result: null,
			counts: { new: 0, duplicate: 0, conflict: 2 },
			rows: [
				row(0, 'Pizza', { kind: 'existing', id: 'a', name: 'Pizza', archived: true }),
				row(1, 'Carbonara', { kind: 'link', id: 'b', name: 'Lasagne', archived: false })
			]
		};
		fetchMock.mockResolvedValueOnce(Response.json(report));
		pick(new File(['{}'], 'meals.json', { type: 'application/json' }));
		const rows = page.getByRole('listitem');
		await expect
			.element(rows.nth(0))
			.toHaveTextContent('Weicht ab Pizza wird übersprungen · passt zu „Pizza“ (im Archiv)');
		await expect
			.element(rows.nth(1))
			.toHaveTextContent(
				`Weicht ab Carbonara wird übersprungen · ${t('data.matchLink', { name: 'Lasagne' })}`
			);
	});

	it('names a server error instead of showing it as a report', async () => {
		fetchMock.mockResolvedValueOnce(Response.json({ message: 'kaputt' }, { status: 500 }));
		pick(new File(['{}'], 'meals.json', { type: 'application/json' }));
		await vi.waitFor(() =>
			expect(toast.error).toHaveBeenCalledExactlyOnceWith(de.data.errors.generic)
		);
		await expect.element(page.getByText('meals.json')).toBeVisible();
	});
});
