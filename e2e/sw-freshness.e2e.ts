// The service worker's offline side of the freshness contract (README): with the network gone or
// the server failing, visited pages and their data come from the cache and the stale banner says so.
import { expect, test } from '@playwright/test';
import { de, t } from '../src/lib/i18n/de';
import { FIXTURE_PLANNED_MEAL, fixtureIds } from './fixture';
import { cachedPaths, expectControlled, focusWindow, login } from './sw';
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

test('server errors: a focus refresh keeps the open plan and shows the stale banner', async ({
	page,
	context
}) => {
	const banner = page.getByRole('status').filter({ hasText: de.offline.stale });
	const planned = page.getByText(FIXTURE_PLANNED_MEAL);

	await login(page);
	await expectControlled(page);
	await page.goto('/plan');
	await focusWindow(page);
	await expect
		.poll(() => cachedPaths(page))
		.toEqual(expect.arrayContaining(['/plan', '/plan/__data.json']));
	await expect(planned).toBeVisible();
	await expect(banner).toHaveCount(0);

	// A proxy's answer during a redeploy, given to the worker's own requests.
	let workerHits = 0;
	const isPlan = (url: URL) => url.pathname === '/plan' || url.pathname === '/plan/__data.json';
	await context.route(isPlan, async (route) => {
		if (route.request().serviceWorker()) workerHits++;
		await route.fulfill({ status: 502, contentType: 'text/html', body: 'Bad Gateway' });
	});

	await focusWindow(page);
	await expect(banner).toBeVisible();
	expect(workerHits).toBeGreaterThan(0);
	await expect(planned).toBeVisible();

	// A page load during the outage shows the cached page, too.
	await page.reload();
	await expect(planned).toBeVisible();
	await expect(banner).toBeVisible();

	await context.unroute(isPlan);
	await focusWindow(page);
	await expect(banner).toHaveCount(0);
	await expect(planned).toBeVisible();
});

test('a focus refresh shows a tag renamed elsewhere and keeps the name typed in its dialog', async ({
	page
}) => {
	const original = 'Schnell';
	const renamed = `Flott ${Date.now().toString(36)}`;
	const typed = 'Ratzfatz';
	// The partner's change: the same form action, sent outside the page.
	const rename = async (name: string) => {
		const response = await page.request.post('/tags?/renameTag', {
			form: { id: fixtureIds().tags[original], name },
			headers: { origin: new URL(page.url()).origin }
		});
		expect(response.ok()).toBe(true);
	};

	await login(page);
	await expectControlled(page);
	await page.goto('/tags');
	const row = (name: string) =>
		page.locator('main li').filter({ has: page.getByText(name, { exact: true }) });
	await row(original).getByRole('button', { name: de.tags.rename }).click();
	const field = page.getByRole('dialog').getByLabel(de.tags.name, { exact: true });
	await field.fill(typed);

	await rename(renamed);
	try {
		await focusWindow(page);
		await expect(row(renamed)).toBeVisible({ timeout: 1000 });
		await expect(field).toHaveValue(typed);
	} finally {
		await rename(original);
	}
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

// Without a worker the page checks on focus that the server answers, then reloads its data
// (invalidateAll), as it does when the worker reports a successful revalidation.
test.describe('focus refresh', () => {
	test.use({ serviceWorkers: 'block' });

	test('the plan item sheet keeps unsaved input across a focus refresh', async ({ page }) => {
		const note = `Notiz ${Date.now().toString(36)}`;
		await login(page);
		await page.goto('/plan');
		// On desktop the empty slots appear after hydration and move the items: a click before that
		// can hit the neighbouring item.
		await expect(
			page.getByRole('button', { name: t('plan.addTo', { slot: de.plan.slots.breakfast }) }).first()
		).toBeVisible();
		await page
			.getByRole('button', { name: t('plan.openItem', { name: FIXTURE_PLANNED_MEAL }) })
			.click();
		const sheet = page.getByRole('dialog', { name: FIXTURE_PLANNED_MEAL });
		const noteField = sheet.getByLabel(de.plan.item.note);
		const cook = sheet.getByRole('radio', { name: E2E_USER.name });
		await noteField.fill(note);
		await sheet.getByText(E2E_USER.name, { exact: true }).click();
		await expect(cook).toBeChecked();

		// The page first checks that the server answers; the refresh is the masked request.
		const refreshed = page.waitForResponse(
			(r) => r.url().includes('/plan/__data.json') && r.url().includes('x-sveltekit-invalidated')
		);
		await focusWindow(page);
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
