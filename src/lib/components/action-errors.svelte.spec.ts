// A submit answered with an error result (server 5xx or unreachable) must keep the page: update()
// would show SvelteKit's error page.
import { toast } from 'svelte-sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { actionErrorMessage, isLoginRedirect } from '#lib/action-errors.ts';
import { de, t } from '#lib/i18n/de.ts';
import { pending, update } from '#lib/test/forms-stub.ts';
import { handleError } from '../../hooks.client.ts';
import LikeButton from './meals/like-button.svelte';
import RediscoverStrip from './rediscover-strip.svelte';

vi.mock('svelte-sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), dismiss: vi.fn() } }));
vi.mock('$app/forms', () => import('#lib/test/forms-stub.ts'));
vi.mock('$app/navigation', () => ({ refreshAll: vi.fn() }));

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
		['a proxy answered 502 with HTML', proxyError, de.errors.lost],
		['a proxy answered 404', proxyNotFound, de.errors.server],
		['the fetch failed', networkError, de.errors.lost]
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
		pending.length = 0;
		vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
	});
	afterEach(() => vi.unstubAllGlobals());

	it('a form names the error, drops a second submit and never disables its button', async () => {
		await render(RediscoverStrip, {
			meals: [{ id: 'm1', name: 'Linsensuppe', image: null }],
			action: '?/plan'
		});
		const meal = page.getByRole('button', { name: 'Linsensuppe' });
		await meal.click();
		await meal.click();
		expect(pending).toHaveLength(1);
		await expect.element(meal).toBeEnabled();
		await expect.element(meal).toHaveFocus();
		await pending[0].answer(networkError);
		expect(toast.error).toHaveBeenCalledExactlyOnceWith(de.errors.lost);
		expect(update).not.toHaveBeenCalled();
		await meal.click();
		expect(pending).toHaveLength(2);
	});

	it('like button names the error and returns to the server value', async () => {
		await render(LikeButton, { mealId: 'm1', name: 'Linsensuppe', liked: false });
		const heart = page.getByRole('button', { name: t('meals.like', { name: 'Linsensuppe' }) });
		await heart.click();
		await expect.element(heart).toHaveAttribute('aria-pressed', 'true');
		await pending[0].answer(serverError);
		await expect.element(heart).toHaveAttribute('aria-pressed', 'false');
		expect(toast.error).toHaveBeenCalledExactlyOnceWith(de.errors.server);
		expect(update).not.toHaveBeenCalled();
	});

	it('like button lets only the latest response reset the heart', async () => {
		await render(LikeButton, { mealId: 'm1', name: 'Linsensuppe', liked: false });
		const heart = page.getByRole('button', { name: t('meals.like', { name: 'Linsensuppe' }) });
		await heart.click();
		await heart.click();
		await heart.click();
		await pending[0].answer(serverError);
		await expect.element(heart).toHaveAttribute('aria-pressed', 'true');
		expect(toast.error).not.toHaveBeenCalled();
	});
});
