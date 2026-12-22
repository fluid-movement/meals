// The item sheet follows the data: it closes when its item disappears, and only says so when
// someone else removed it.
import type { ActionResult, SubmitFunction } from '$app/forms';
import { toast } from 'svelte-sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { de, t } from '#lib/i18n/de.ts';
import PlanBoard from './plan-board.svelte';
import type { PlanItem } from './types.ts';

const stub = vi.hoisted((): { answer: ((result: unknown) => Promise<void>) | null } => ({
	answer: null
}));

vi.mock('svelte-sonner', () => ({
	toast: { success: vi.fn(), error: vi.fn(), getActiveToasts: () => [] }
}));
// Stands in for enhance: a submit stays in flight until the test answers it.
vi.mock('$app/forms', () => ({
	enhance: (form: HTMLFormElement, submit: SubmitFunction) => {
		const onsubmit = async (event: SubmitEvent) => {
			event.preventDefault();
			const action = new URL(form.action);
			const callback = await submit({ action } as Parameters<SubmitFunction>[0]);
			stub.answer = async (result) => {
				await callback?.({
					result: result as ActionResult,
					update: () => Promise.resolve()
				} as never);
			};
		};
		const listener = (event: SubmitEvent) => void onsubmit(event);
		form.addEventListener('submit', listener);
		return { destroy: () => form.removeEventListener('submit', listener) };
	}
}));

const item: PlanItem = {
	id: 'i1',
	date: '2026-03-02',
	slot: 'dinner',
	note: null,
	cook_user_id: null,
	cook_name: null,
	sort_order: 0,
	meal: { id: 'm1', name: 'Linsensuppe', image: null, archived_at: null }
};
const props = {
	dates: ['2026-03-02'],
	items: [item],
	meals: [],
	cooks: [],
	today: '2026-03-02',
	actionPrefix: '?',
	variant: 'day' as const
};

const sheet = () => page.getByRole('dialog');

async function openSheet() {
	const view = await render(PlanBoard, props);
	await page.getByRole('button', { name: t('plan.openItem', { name: item.meal.name }) }).click();
	await expect.element(sheet()).toBeVisible();
	return view;
}

describe('plan board item sheet', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		stub.answer = null;
	});

	it('closes with a message when the item disappears from the data', async () => {
		const view = await openSheet();
		await view.rerender({ items: [] });
		await expect.element(sheet()).not.toBeInTheDocument();
		expect(toast.error).toHaveBeenCalledExactlyOnceWith(de.plan.errors.not_found);
	});

	it('says nothing about the own removal, even if the data refreshes first', async () => {
		const view = await openSheet();
		await page.getByRole('button', { name: de.plan.item.remove }).click();
		await vi.waitFor(() => expect(stub.answer).not.toBeNull());
		await view.rerender({ items: [] });
		await stub.answer!({
			type: 'success',
			status: 200,
			data: { removed: { ...item, meal_id: item.meal.id } }
		});
		await expect.element(sheet()).not.toBeInTheDocument();
		// Only the undo toast, which still names the meal.
		expect(toast.success).toHaveBeenCalledTimes(1);
		expect(vi.mocked(toast.success).mock.calls[0][0]).toContain(item.meal.name);
		expect(toast.error).not.toHaveBeenCalled();
	});
});
