// The search inputs follow the URL: nav link, back/forward and Enter (the debounce is for typing).
import { expect, test } from '@playwright/test';
import { de, t } from '../src/lib/i18n/de';
import { fixtureIds } from './fixture';
import { login } from './sw';

test('search inputs follow the URL and Enter applies at once', async ({ page }) => {
	const input = page.getByRole('searchbox', { name: de.search.label });
	const count = page.getByText(/^(\d+|1) Treffer$/);

	await login(page);
	await page.goto('/search');
	await expect(count).toBeVisible();
	const total = async () => Number((await count.textContent())?.match(/\d+/)?.[0]);
	const unfiltered = await total();

	await input.pressSequentially('Suppe');
	await expect(page).toHaveURL(/\/search\?q=Suppe$/);
	await expect(count).toHaveText(t('search.resultCount', { n: 2 }));

	// The nav link clears the filter, and the input with it.
	await page.getByRole('link', { name: de.nav.search, exact: true }).click();
	await expect(page).toHaveURL(/\/search$/);
	await expect(input).toHaveValue('');
	// Other specs add meals to the shared database meanwhile, so "all" means at least the earlier total.
	await expect(page.getByRole('link', { name: /Käsespätzle/ })).toBeVisible();
	expect(await total()).toBeGreaterThanOrEqual(unfiltered);

	await page.goBack();
	await expect(page).toHaveURL(/q=Suppe/);
	await expect(input).toHaveValue('Suppe');
	await page.goForward();
	await expect(page).toHaveURL(/\/search$/);
	await expect(input).toHaveValue('');

	// Enter does not wait for the 300 ms pause.
	await input.fill('Linsen');
	await input.press('Enter');
	await expect(page).toHaveURL(/q=Linsen/, { timeout: 250 });
	await expect(input).toHaveValue('Linsen');
});

test('quick filter taps add up and show at once', async ({ page }) => {
	const chip = (name: string) => page.getByRole('button', { name: new RegExp(`^${name}`) });
	const { tags } = fixtureIds();

	await login(page);
	await page.goto('/search');
	await expect(chip('Vegetarisch')).toHaveAttribute('data-state', 'neutral');

	// Replies wait until the test lets them through.
	let release = () => {};
	const released = new Promise<void>((resolve) => (release = resolve));
	await page.route('**/search/__data.json*', async (route) => {
		await released;
		// The second tap aborts the first request.
		await route.continue().catch(() => {});
	});

	await chip('Vegetarisch').click();
	await expect(chip('Vegetarisch')).toHaveAttribute('data-state', 'include');
	await expect(page).toHaveURL(/\/search$/);
	await chip('Schnell').click();
	await expect(chip('Schnell')).toHaveAttribute('data-state', 'include');
	release();

	await expect(page).toHaveURL(`/search?inc=${tags.Vegetarisch}&inc=${tags.Schnell}`);
	await expect(chip('Vegetarisch')).toHaveAttribute('data-state', 'include');
	await expect(chip('Schnell')).toHaveAttribute('data-state', 'include');
});
