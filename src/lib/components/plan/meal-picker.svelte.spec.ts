// While something is typed only the matching meals show; the sections above the list (wishes,
// suggestions) come back when the field is empty.
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { de } from '#lib/i18n/de.ts';
import MealPicker from './meal-picker.svelte';

vi.mock('$app/forms', () => import('#lib/test/forms-stub.ts'));
vi.mock('$app/navigation', () => ({ refreshAll: vi.fn() }));

const meal = (id: string, name: string) => ({ id, name, image: null });

describe('meal picker', () => {
	it('hides the sections above the list while something is typed', async () => {
		await render(MealPicker, {
			props: {
				target: { date: '2026-03-02', slot: 'dinner' as const },
				meals: [meal('m1', 'Linsensuppe'), meal('m2', 'Gemüsecurry')],
				actionPrefix: '?',
				top: createRawSnippet(() => ({ render: () => '<p>Extra section</p>' })),
				onclose: () => {}
			}
		});
		const extra = page.getByText('Extra section');
		const search = page.getByLabelText(de.plan.picker.searchLabel);
		const soup = page.getByRole('button', { name: 'Linsensuppe', exact: true });
		await expect.element(extra).toBeVisible();

		await search.fill('curry');
		await expect.element(extra).not.toBeInTheDocument();
		await expect.element(soup).not.toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: 'Gemüsecurry', exact: true }))
			.toBeVisible();

		await search.fill('');
		await expect.element(extra).toBeVisible();
		await expect.element(soup).toBeVisible();
	});
});
