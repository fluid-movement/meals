// A submit answered with an error result (server 5xx or unreachable) must keep the page: update()
// would show SvelteKit's error page.
import type { ActionResult, SubmitFunction } from '$app/forms';
import { toast } from 'svelte-sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { de } from '#lib/i18n/de.ts';
import LikeButton from './meals/like-button.svelte';
import RediscoverStrip from './rediscover-strip.svelte';

type Answer = (result: unknown) => Promise<void>;
const stub = vi.hoisted((): { pending: Answer[]; update: number } => ({ pending: [], update: 0 }));

vi.mock('svelte-sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
// Stands in for enhance: each submit waits until the test answers it with an action result.
vi.mock('$app/forms', () => ({
	enhance: (form: HTMLFormElement, submit: SubmitFunction) => {
		const run = async () => {
			const callback = await submit({
				action: new URL(form.action),
				formData: new FormData(form)
			} as Parameters<SubmitFunction>[0]);
			stub.pending.push(async (result) => {
				await callback?.({
					result: result as ActionResult,
					update: () => {
						stub.update++;
						return Promise.resolve();
					}
				} as never);
			});
		};
		const onsubmit = (event: SubmitEvent) => {
			event.preventDefault();
			void run();
		};
		form.addEventListener('submit', onsubmit);
		return { destroy: () => form.removeEventListener('submit', onsubmit) };
	}
}));

const serverError = { type: 'error', status: 500, error: {} };
const networkError = { type: 'error', error: {} };

describe('error results keep the page', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		stub.pending = [];
		stub.update = 0;
	});

	it('planForm names the error and ends the busy state', async () => {
		await render(RediscoverStrip, {
			meals: [{ id: 'm1', name: 'Linsensuppe', image: null }],
			action: '?/plan'
		});
		const meal = page.getByRole('button', { name: 'Linsensuppe' });
		await meal.click();
		await expect.element(meal).toBeDisabled();
		await stub.pending[0](networkError);
		await expect.element(meal).toBeEnabled();
		expect(toast.error).toHaveBeenCalledExactlyOnceWith(de.errors.network);
		expect(stub.update).toBe(0);
	});

	it('like button names the error and returns to the server value', async () => {
		await render(LikeButton, { mealId: 'm1', liked: false });
		const heart = page.getByRole('button', { name: de.meals.like });
		await heart.click();
		await expect.element(heart).toHaveAttribute('aria-pressed', 'true');
		await stub.pending[0](serverError);
		await expect.element(heart).toHaveAttribute('aria-pressed', 'false');
		expect(toast.error).toHaveBeenCalledExactlyOnceWith(de.errors.server);
		expect(stub.update).toBe(0);
	});

	it('like button lets only the latest response reset the heart', async () => {
		await render(LikeButton, { mealId: 'm1', liked: false });
		const heart = page.getByRole('button', { name: de.meals.like });
		await heart.click();
		await heart.click();
		await heart.click();
		await stub.pending[0](serverError);
		await expect.element(heart).toHaveAttribute('aria-pressed', 'true');
		expect(toast.error).not.toHaveBeenCalled();
	});
});
