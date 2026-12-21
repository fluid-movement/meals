// The service worker's offline side of the freshness contract (README): with the network gone,
// visited pages and their data come from the cache and the stale banner says so.
import { expect, test } from '@playwright/test';
import { de } from '../src/lib/i18n/de';
import { FIXTURE_PLANNED_MEAL } from './fixture';
import { cachedPaths, expectControlled, login } from './sw';

test('offline: visited pages render from the cache with the stale banner', async ({
	page,
	context
}) => {
	const banner = page.getByRole('status').filter({ hasText: de.offline.stale });
	const nav = (name: string) => page.getByRole('link', { name, exact: true });
	const mealsHeading = page.getByRole('heading', { level: 1, name: de.meals.title });
	const planHeading = page.getByRole('heading', { level: 1, name: de.plan.title });

	await login(page);
	await expectControlled(page);

	// Warm: a full load caches the /meals document, client navigations fill the data entries.
	await page.goto('/meals');
	await nav(de.nav.plan).click();
	await expect(planHeading).toBeVisible();
	await nav(de.nav.meals).click();
	await expect(mealsHeading).toBeVisible();
	await expect
		.poll(() => cachedPaths(page))
		.toEqual(expect.arrayContaining(['/meals', '/meals/__data.json', '/plan/__data.json']));
	await expect(banner).toHaveCount(0);

	// setOffline reaches the worker's own fetch() in this Playwright version: the unvisited route
	// below gets the worker's offline page, which proves the network is really off for it.
	await context.setOffline(true);

	await nav(de.nav.plan).click();
	await expect(planHeading).toBeVisible();
	await expect(page.getByText(FIXTURE_PLANNED_MEAL)).toBeVisible();
	await expect(banner).toBeVisible();

	await nav(de.nav.meals).click();
	await expect(mealsHeading).toBeVisible();
	await page.reload();
	await expect(mealsHeading).toBeVisible();
	await expect(page.getByRole('link', { name: /Linsensuppe/ })).toBeVisible();
	await expect(banner).toBeVisible();

	// Back online, the next data request comes from the network and the banner goes away.
	await context.setOffline(false);
	await nav(de.nav.plan).click();
	await expect(planHeading).toBeVisible();
	await expect(banner).toHaveCount(0, { timeout: 1000 });

	await context.setOffline(true);
	await page.goto('/tags');
	await expect(page.getByRole('heading', { name: de.offline.title })).toBeVisible();
});

test('the built app is controlled by the worker after login and a reload', async ({ page }) => {
	await login(page);
	await page.reload();
	const controlled = await page.evaluate(async () => {
		await navigator.serviceWorker.ready;
		return navigator.serviceWorker.controller !== null;
	});
	expect(controlled).toBe(true);
});
