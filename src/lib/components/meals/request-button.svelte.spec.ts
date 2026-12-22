// The toast says what went wrong: only a 404 may claim the meal is gone.
import type { ActionResult, SubmitFunction } from '$app/forms';
import { toast } from 'svelte-sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { de } from '#lib/i18n/de.ts';
import RequestButton from './request-button.svelte';

const stub = vi.hoisted((): { result: unknown; update: number; reset?: boolean } => ({
	result: null,
	update: 0
}));

vi.mock('svelte-sonner', () => ({ toast: { success: vi.fn(), info: vi.fn(), error: vi.fn() } }));
// Stands in for enhance: every submit gets the stubbed action result.
vi.mock('$app/forms', () => ({
	enhance: (form: HTMLFormElement, submit: SubmitFunction) => {
		const run = async () => {
			const callback = await submit({
				formData: new FormData(form)
			} as Parameters<SubmitFunction>[0]);
			await callback?.({
				result: stub.result as ActionResult,
				update: (options?: { reset?: boolean }) => {
					stub.update++;
					stub.reset = options?.reset;
					return Promise.resolve();
				}
			} as never);
		};
		const onsubmit = (event: SubmitEvent) => {
			event.preventDefault();
			void run();
		};
		form.addEventListener('submit', onsubmit);
		return { destroy: () => form.removeEventListener('submit', onsubmit) };
	}
}));

async function submitWith(result: unknown) {
	stub.result = result;
	await render(RequestButton, { mealId: 'm1' });
	await page.getByRole('button', { name: de.requests.request }).click();
	await vi.waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1));
	return vi.mocked(toast.error).mock.calls[0][0];
}

describe('request button errors', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		stub.update = 0;
	});

	it('says the meal is gone for a 404', async () => {
		expect(await submitWith({ type: 'failure', status: 404 })).toBe(de.meals.notFound);
	});

	it('names a server error and keeps the page', async () => {
		expect(await submitWith({ type: 'error', status: 500, error: {} })).toBe(de.errors.server);
		expect(stub.update).toBe(0);
	});

	it('names a network failure, which has no status', async () => {
		expect(await submitWith({ type: 'error', error: {} })).toBe(de.errors.network);
		expect(stub.update).toBe(0);
	});
});

describe('request button wishes', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		stub.update = 0;
		stub.reset = undefined;
	});

	async function wish(requested: 'created' | 'exists', note: string) {
		stub.result = { type: 'success', status: 200, data: { requested } };
		await render(RequestButton, { mealId: 'm1', withNote: true });
		const field = page.getByRole('textbox', { name: de.requests.noteLabel });
		if (note) await field.fill(note);
		await page.getByRole('button', { name: de.requests.request }).click();
		await vi.waitFor(() => expect(stub.update).toBe(1));
		return field;
	}

	it('keeps a second note and says it was not saved', async () => {
		const field = await wish('exists', 'mit Käse');
		expect(toast.info).toHaveBeenCalledWith(de.requests.noteNotSaved);
		expect(stub.reset).toBe(false);
		await expect.element(field).toHaveValue('mit Käse');
	});

	it('stays as before for an existing wish without a note', async () => {
		await wish('exists', '');
		expect(toast.info).toHaveBeenCalledWith(de.requests.alreadyRequested);
		expect(stub.reset).toBe(true);
	});

	it('stays as before for a new wish with a note', async () => {
		await wish('created', 'mit Käse');
		expect(toast.success).toHaveBeenCalledWith(de.requests.requested);
		expect(stub.reset).toBe(true);
	});
});
