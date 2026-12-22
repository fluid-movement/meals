import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { de } from '#lib/i18n/de.ts';
import ErrorPage from './+error.svelte';

const state = vi.hoisted(() => ({ status: 500, error: { message: 'Internal Error' } }));
vi.mock('$app/state', () => ({ page: state }));

const retry = () => page.getByRole('button', { name: de.common.retry });
const heading = (name: string) => page.getByRole('heading', { name, level: 1 });

describe('+error', () => {
	beforeEach(() => {
		state.status = 500;
	});

	it('offers a retry and its own wording for a server error', async () => {
		await render(ErrorPage);
		await expect.element(heading(de.errorPage.serverTitle)).toBeVisible();
		await expect.element(retry()).toBeVisible();
		await expect.element(page.getByText('Internal Error')).not.toBeInTheDocument();
	});

	it('words a 404 differently and has nothing to retry', async () => {
		state.status = 404;
		await render(ErrorPage);
		await expect.element(heading(de.errors.notFound)).toBeVisible();
		await expect.element(retry()).not.toBeInTheDocument();
	});
});
