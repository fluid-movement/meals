// The golden path: the real user flow on the production build with the service worker active.
// Standing gate (README, AGENTS.md): every later issue keeps it green. Every freshness assertion
// waits at most 1 s, and nothing reloads or fires focus events, so a stale cache cannot hide.
import { expect, test, type Page } from '@playwright/test';
import { de, t } from '../src/lib/i18n/de';
import { formatLongDate } from '../src/lib/i18n/format';
import { today } from '../src/lib/date';
import { E2E_TIMEZONE } from './user';
import { cachedPaths, expectControlled, login } from './sw';

const FRESH = { timeout: 1000 };

/** Meals in the household, read through the export (no markup). */
async function mealCount(page: Page): Promise<number> {
	const response = await page.request.get('/settings/data/export?kind=meals');
	expect(response.ok()).toBe(true);
	return ((await response.json()) as { meals: unknown[] }).meals.length;
}

test('create, edit, heart, plan, request, import dry run and logout stay fresh', async ({
	page
}, testInfo) => {
	const suffix = `${testInfo.repeatEachIndex}-${Date.now().toString(36)}`;
	const name = `Golden Bowl ${suffix}`;
	const renamed = `Golden Curry ${suffix}`;

	// Online the stale banner never shows: record it if it ever appears in any document.
	await page.addInitScript((text) => {
		const seen = () => {
			if (document.body?.textContent?.includes(text)) sessionStorage.setItem('stale-seen', '1');
		};
		new MutationObserver(seen).observe(document, {
			subtree: true,
			childList: true,
			characterData: true
		});
	}, de.offline.stale);
	const staleSeen = () => page.evaluate(() => sessionStorage.getItem('stale-seen') !== null);
	const nav = (label: string) => page.getByRole('link', { name: label, exact: true });
	const heading = (text: string) => page.getByRole('heading', { level: 1, name: text });
	// Scoped to the page content: a toast is a list item too and may name the meal.
	const mealRow = (text: string) =>
		page.getByRole('main').getByRole('listitem').filter({ hasText: text });
	const back = () => page.getByRole('link', { name: new RegExp(de.common.back) }).click();

	await login(page);
	await expectControlled(page);

	// Warm the caches the way a user does: visit the cached pages first.
	await nav(de.nav.meals).click();
	await expect(heading(de.meals.title)).toBeVisible();
	await nav(de.nav.wishes).click();
	await expect(heading(de.requests.title)).toBeVisible();
	await nav(de.nav.meals).click();
	await expect(heading(de.meals.title)).toBeVisible();

	// Create: the redirect shows the new meal, and the cached list has it after "Zurück".
	await page.getByRole('link', { name: de.meals.newShort }).click();
	await page.getByLabel(de.meals.fields.name, { exact: true }).fill(name);
	await page.getByRole('button', { name: de.common.save, exact: true }).click();
	await expect(heading(name)).toBeVisible();
	await back();
	await expect(mealRow(name)).toBeVisible(FRESH);

	// Edit: the detail page (visited, so cached) shows the new name, and so does the list.
	await mealRow(name).getByRole('link').first().click();
	await expect(heading(name)).toBeVisible();
	await page.getByRole('link', { name: new RegExp(de.common.edit) }).click();
	await page.getByLabel(de.meals.fields.name, { exact: true }).fill(renamed);
	await page.getByRole('button', { name: de.common.save, exact: true }).click();
	await expect(page).toHaveURL(/\/meals\/[^/]+$/);
	await expect(heading(renamed)).toBeVisible(FRESH);
	await back();
	await expect(mealRow(renamed)).toBeVisible(FRESH);
	await expect(mealRow(name)).toHaveCount(0, FRESH);

	// Heart: a fast double tap sends the desired state twice and ends unliked.
	const heart = mealRow(renamed).locator('button[aria-pressed]');
	await expect(heart).toHaveAttribute('aria-pressed', 'false');
	await heart.dblclick({ delay: 20 });
	await page.waitForTimeout(2000);
	await expect(heart).toHaveAttribute('aria-pressed', 'false', FRESH);

	// Heart: the optimistic state must not flip back to the cached one.
	await heart.click();
	await page.waitForTimeout(100);
	await expect(heart).toHaveAttribute('aria-pressed', 'true', FRESH);
	await page.waitForTimeout(1900);
	await expect(heart).toHaveAttribute('aria-pressed', 'true', FRESH);

	// Plan it into today's lunch twice: each time the plan shows one more.
	await nav(de.nav.plan).click();
	await expect(heading(de.plan.title)).toBeVisible();
	const day = page.getByRole('region', {
		name: formatLongDate(today(E2E_TIMEZONE)),
		exact: true
	});
	const planned = page.getByRole('button', { name: t('plan.openItem', { name: renamed }) });
	await expect(planned).toHaveCount(0);
	for (const count of [1, 2]) {
		await day.getByRole('button', { name: t('plan.addTo', { slot: de.plan.slots.lunch }) }).click();
		const picker = page.getByRole('dialog');
		await picker.getByLabel(de.plan.picker.searchLabel).fill(renamed);
		// The meal list, not the "Wiederentdecken" strip, which may offer the same meal.
		await picker
			.locator('section')
			.filter({
				has: page.getByRole('heading', { name: de.plan.picker.mealsHeading, exact: true })
			})
			.getByRole('button', { name: renamed, exact: true })
			.click();
		await expect(picker).toBeHidden();
		await expect(planned).toHaveCount(count, FRESH);
	}

	// Request it, then remove the request: the cached Wünsche page follows both.
	await nav(de.nav.meals).click();
	await expect(heading(de.meals.title)).toBeVisible();
	await mealRow(renamed)
		.getByRole('button', { name: t('meals.rowActions', { name: renamed }) })
		.click();
	await page.getByRole('menuitem', { name: de.requests.request }).click();
	await expect(page.getByText(de.requests.requested)).toBeVisible();
	await nav(de.nav.wishes).click();
	await expect(heading(de.requests.title)).toBeVisible();
	const wish = mealRow(renamed);
	await expect(wish).toBeVisible(FRESH);
	await wish.getByRole('button', { name: de.requests.remove }).click();
	await expect(wish).toHaveCount(0, FRESH);

	// Import dry run: the preview lists the file, nothing is written.
	const before = await mealCount(page);
	await page.getByRole('button', { name: de.nav.moreMenu }).click();
	await page.getByRole('menuitem', { name: de.nav.data }).click();
	await expect(heading(de.data.title)).toBeVisible();
	const file = {
		format: 'meal-inspo',
		version: 1,
		kind: 'meals',
		meals: [{ name: `Golden Import ${suffix}` }]
	};
	await page.getByLabel(de.data.file, { exact: true }).setInputFiles({
		name: 'meals.json',
		mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify(file))
	});
	await expect(
		page.getByText(t('data.summary', { new: 1, duplicate: 0, conflict: 0, error: 0 }))
	).toBeVisible();
	expect(await mealCount(page)).toBe(before);

	await expect(page.getByText(de.offline.stale)).toHaveCount(0);
	expect(await staleSeen()).toBe(false);

	// Logout: back on /login with the saved pages gone.
	await page.getByRole('button', { name: de.nav.moreMenu }).click();
	expect(await cachedPaths(page)).toContain('/meals');
	await page.getByRole('menuitem', { name: de.nav.logout }).click();
	await expect(page).toHaveURL('/login');
	await expect.poll(() => cachedPaths(page)).toEqual([]);
	expect(await staleSeen()).toBe(false);
});
