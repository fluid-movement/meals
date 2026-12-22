// The item sheet follows the data: it closes when its item disappears, and only says so when
// someone else removed it.
import { toast } from 'svelte-sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { de, t } from '#lib/i18n/de.ts';
import { pending } from '#lib/test/forms-stub.ts';
import PlanBoard from './plan-board.svelte';
import type { PlanItem } from './types.ts';

vi.mock('svelte-sonner', () => ({
	toast: { success: vi.fn(), error: vi.fn(), dismiss: vi.fn(), getActiveToasts: () => [] }
}));
vi.mock('$app/forms', () => import('#lib/test/forms-stub.ts'));
vi.mock('$app/navigation', () => ({ refreshAll: vi.fn() }));

const noAnswer = () => Promise.reject(new TypeError('Failed to fetch'));
const never = () => new Promise<never>(() => {});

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
		pending.length = 0;
		vi.stubGlobal('fetch', noAnswer);
	});
	afterEach(() => vi.unstubAllGlobals());

	it('closes with a message when the item disappears from the data', async () => {
		const view = await openSheet();
		await view.rerender({ items: [] });
		await expect.element(sheet()).not.toBeInTheDocument();
		expect(toast.error).toHaveBeenCalledExactlyOnceWith(de.plan.errors.not_found);
	});

	it('keeps what is typed when the data refresh', async () => {
		const view = await openSheet();
		const note = sheet().getByLabelText(de.plan.item.note);
		await note.fill('mit Reis');
		await view.rerender({ items: [{ ...item, note: 'vom anderen Handy' }] });
		await expect.element(note).toHaveValue('mit Reis');
	});

	it.each([
		['fails', noAnswer],
		['hangs', never]
	])('confirms a saved note and closes, even if the refresh %s', async (_, answer) => {
		vi.stubGlobal('fetch', answer);
		await openSheet();
		await sheet().getByRole('button', { name: de.plan.item.save }).click();
		void pending[0].answer({ type: 'success', status: 200, data: { id: item.id } });
		await expect.element(sheet()).not.toBeInTheDocument();
		expect(toast.success).toHaveBeenCalledExactlyOnceWith(de.plan.toast.saved);
		expect(toast.error).not.toHaveBeenCalled();
	});

	it('closes on the answer to the own removal, before the refresh, without the message', async () => {
		vi.stubGlobal('fetch', never);
		const view = await openSheet();
		await page.getByRole('button', { name: de.plan.item.remove }).click();
		void pending[0].answer({
			type: 'success',
			status: 200,
			data: { removed: { ...item, meal_id: item.meal.id } }
		});
		await expect.element(sheet()).not.toBeInTheDocument();
		await view.rerender({ items: [] });
		// Only the undo toast, which names the meal.
		expect(toast.success).toHaveBeenCalledTimes(1);
		expect(vi.mocked(toast.success).mock.calls[0][0]).toContain(item.meal.name);
		expect(toast.error).not.toHaveBeenCalled();
	});
});
