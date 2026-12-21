// The service worker's offline side of the freshness contract (README): with the network gone,
// visited pages and their data come from the cache and the stale banner says so.
import { expect, test } from '@playwright/test';
import { de, t } from '../src/lib/i18n/de';
import { FIXTURE_PLANNED_MEAL } from './fixture';
import { cachedPaths, expectControlled, login } from './sw';
import { E2E_USER } from './user';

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

// Without a worker a focus event reloads the page's data itself (invalidateAll), the same path
// the worker triggers when the revalidated page changed.
test.describe('focus refresh', () => {
	test.use({ serviceWorkers: 'block' });

	test('the plan item sheet keeps unsaved input across a focus refresh', async ({ page }) => {
		const note = `Notiz ${Date.now().toString(36)}`;
		await login(page);
		await page.goto('/plan');
		await page
			.getByRole('button', { name: t('plan.openItem', { name: FIXTURE_PLANNED_MEAL }) })
			.click();
		const sheet = page.getByRole('dialog');
		const noteField = sheet.getByLabel(de.plan.item.note);
		const cook = sheet.getByRole('radio', { name: E2E_USER.name });
		await noteField.fill(note);
		await sheet.getByText(E2E_USER.name, { exact: true }).click();
		await expect(cook).toBeChecked();

		const refreshed = page.waitForResponse((r) => r.url().includes('/plan/__data.json'));
		await page.evaluate(() => window.dispatchEvent(new Event('focus')));
		await refreshed;
		await page.waitForTimeout(300);
		await expect(noteField).toHaveValue(note);
		await expect(cook).toBeChecked();

		// Saved values are shown when the sheet opens again.
		await sheet.getByRole('button', { name: de.plan.item.save, exact: true }).click();
		await expect(sheet).toBeHidden();
		await page
			.getByRole('button', { name: t('plan.openItem', { name: FIXTURE_PLANNED_MEAL }) })
			.click();
		await expect(sheet.getByLabel(de.plan.item.note)).toHaveValue(note);
		await expect(sheet.getByRole('radio', { name: E2E_USER.name })).toBeChecked();
	});
});
