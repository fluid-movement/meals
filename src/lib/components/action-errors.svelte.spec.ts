// A submit answered with an error result (server 5xx or unreachable) must keep the page: update()
// would show SvelteKit's error page.
import type { ActionResult, SubmitFunction } from '$app/forms';
import { toast } from 'svelte-sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { actionErrorMessage, isLoginRedirect } from '#lib/action-errors.ts';
import { de, t } from '#lib/i18n/de.ts';
import { handleError } from '../../hooks.client.ts';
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

// The shapes SvelteKit's enhance produces: `status` is set only when the action itself answered.
const serverError = { type: 'error', status: 500, error: { status: 500, message: 'x' } };
const hookError = { type: 'error', error: { status: 500, message: de.errors.generic } };
const proxyError = { type: 'error', error: { status: 502, message: 'Bad Gateway' } };
const proxyNotFound = { type: 'error', error: { status: 404, message: 'Not Found' } };
// A failed fetch: SvelteKit's fallback plus what our client hook adds.
const networkError = {
	type: 'error',
	error: {
		status: 500,
		message: 'Internal Error',
		...handleError({ kind: 'unknown', error: new TypeError('Failed to fetch') } as never)
	}
};

describe('actionErrorMessage', () => {
	it.each([
		['the action failed', serverError, de.errors.server],
		['the server hook failed', hookError, de.errors.server],
		['a proxy answered 502 with HTML', proxyError, de.errors.server],
		['a proxy answered 404', proxyNotFound, de.errors.server],
		['the fetch failed', networkError, de.errors.network],
		['the action answered 404', { ...serverError, status: 404 }, de.meals.notFound]
	])('%s', (_, result, text) => {
		expect(actionErrorMessage(result as Parameters<typeof actionErrorMessage>[0])).toBe(text);
	});
});

describe('isLoginRedirect', () => {
	it.each([
		['/login?redirectTo=%2Fmeals%2Fnew', true],
		[`${location.origin}/login?redirectTo=%2Fmeals%2Fnew`, true],
		['/meals/login', false],
		['/meals/m1', false]
	])('%s: %s', (to, expected) => {
		expect(isLoginRedirect({ type: 'redirect', status: 303, location: to })).toBe(expected);
	});
});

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
		await render(LikeButton, { mealId: 'm1', name: 'Linsensuppe', liked: false });
		const heart = page.getByRole('button', { name: t('meals.like', { name: 'Linsensuppe' }) });
		await heart.click();
		await expect.element(heart).toHaveAttribute('aria-pressed', 'true');
		await stub.pending[0](serverError);
		await expect.element(heart).toHaveAttribute('aria-pressed', 'false');
		expect(toast.error).toHaveBeenCalledExactlyOnceWith(de.errors.server);
		expect(stub.update).toBe(0);
	});

	it('like button lets only the latest response reset the heart', async () => {
		await render(LikeButton, { mealId: 'm1', name: 'Linsensuppe', liked: false });
		const heart = page.getByRole('button', { name: t('meals.like', { name: 'Linsensuppe' }) });
		await heart.click();
		await heart.click();
		await heart.click();
		await stub.pending[0](serverError);
		await expect.element(heart).toHaveAttribute('aria-pressed', 'true');
		expect(toast.error).not.toHaveBeenCalled();
	});
});
