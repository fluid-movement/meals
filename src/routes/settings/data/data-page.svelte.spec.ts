// A file that can no longer be read is told apart from a failing network.
import { toast } from 'svelte-sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { de } from '#lib/i18n/de.ts';
import DataPage from './+page.svelte';

vi.mock('svelte-sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), dismiss: vi.fn() } }));

const fetchMock = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')));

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
});
