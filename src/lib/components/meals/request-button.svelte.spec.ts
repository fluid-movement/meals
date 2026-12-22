// A stored note leaves the field; one that was not stored stays, and the toast says so.
import { toast } from 'svelte-sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { de } from '#lib/i18n/de.ts';
import { pending, update } from '#lib/test/forms-stub.ts';
import RequestButton from './request-button.svelte';

vi.mock('svelte-sonner', () => ({
	toast: { success: vi.fn(), info: vi.fn(), error: vi.fn(), dismiss: vi.fn() }
}));
vi.mock('$app/forms', () => import('#lib/test/forms-stub.ts'));
vi.mock('$app/navigation', () => ({ refreshAll: vi.fn() }));

beforeEach(() => {
	vi.clearAllMocks();
	pending.length = 0;
	vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
});
afterEach(() => vi.unstubAllGlobals());

async function wish(note: string, result: unknown) {
	await render(RequestButton, { mealId: 'm1', withNote: true });
	const field = page.getByRole('textbox', { name: de.requests.noteLabel });
	if (note) await field.fill(note);
	await page.getByRole('button', { name: de.requests.request }).click();
	await pending[0].answer(result);
	expect(update).not.toHaveBeenCalled();
	return field;
}
const stored = (requested: 'created' | 'exists') => ({
	type: 'success',
	status: 200,
	data: { requested }
});

describe('request button', () => {
	it('empties the note of a new wish', async () => {
		const field = await wish('mit Käse', stored('created'));
		expect(toast.success).toHaveBeenCalledExactlyOnceWith(de.requests.requested);
		await expect.element(field).toHaveValue('');
	});

	it('keeps a second note and says it was not saved', async () => {
		const field = await wish('mit Käse', stored('exists'));
		expect(toast.info).toHaveBeenCalledExactlyOnceWith(de.requests.noteNotSaved);
		await expect.element(field).toHaveValue('mit Käse');
	});

	it('names an existing wish without a note', async () => {
		await wish('', stored('exists'));
		expect(toast.info).toHaveBeenCalledExactlyOnceWith(de.requests.alreadyRequested);
	});

	it.each([
		[
			'the meal is gone',
			{ type: 'failure', status: 404, data: { error: de.meals.notFound } },
			de.meals.notFound
		],
		['the server failed', { type: 'error', status: 500, error: {} }, de.errors.server],
		['no answer came', { type: 'error', error: {} }, de.errors.lost]
	])('keeps the note when %s', async (_, result, text) => {
		const field = await wish('mit Käse', result);
		expect(toast.error).toHaveBeenCalledExactlyOnceWith(text);
		await expect.element(field).toHaveValue('mit Käse');
	});
});
