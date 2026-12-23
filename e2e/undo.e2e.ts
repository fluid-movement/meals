// Removing a planned item happens at once; "Rückgängig" in the toast puts it back for good.
import { expect, test } from '@playwright/test';
import { de, t } from '../src/lib/i18n/de';
import { formatLongDate } from '../src/lib/i18n/format';
import { FIXTURE_PLANNED_MEAL, FIXTURE_PLANNED_SLOT, fixtureIds } from './fixture';
import { answerFromNewBuild, login } from './sw';

test('undoing the removal of a planned item restores it in its slot', async ({ page }) => {
	const { plannedDate } = fixtureIds();
	await login(page);
	await page.goto(`/plan/${plannedDate}`);
	const slot = page
		.getByRole('region', { name: formatLongDate(plannedDate), exact: true })
		.locator(':scope > div')
		.filter({
			has: page.getByRole('heading', { name: de.plan.slots[FIXTURE_PLANNED_SLOT], exact: true })
		});
	const item = slot.getByRole('button', {
		name: t('plan.openItem', { name: FIXTURE_PLANNED_MEAL })
	});
	await expect(item).toHaveCount(1);

	await item.click();
	await page.getByRole('dialog').getByRole('button', { name: de.plan.item.remove }).click();
	await expect(item).toHaveCount(0);
	await expect(
		page.getByText(t('plan.toast.removed', { name: FIXTURE_PLANNED_MEAL }))
	).toBeVisible();

	await page.getByRole('button', { name: de.common.undo }).click();
	await expect(item).toHaveCount(1);
	await page.reload();
	await expect(item).toHaveCount(1);
});

test('undo works after the user has left the page', async ({ page }) => {
	const { plannedDate } = fixtureIds();
	await login(page);
	await page.goto(`/plan/${plannedDate}`);
	const item = page.getByRole('button', {
		name: t('plan.openItem', { name: FIXTURE_PLANNED_MEAL })
	});
	await item.click();
	await page.getByRole('dialog').getByRole('button', { name: de.plan.item.remove }).click();
	await expect(item).toHaveCount(0);
	await page.getByRole('link', { name: de.nav.meals, exact: true }).click();
	await expect(page.getByRole('heading', { level: 1, name: de.meals.title })).toBeVisible();

	await page.getByRole('button', { name: de.common.undo }).click();
	await expect(page.getByText(de.common.restored)).toBeVisible();
	await expect(page).toHaveURL('/meals');
	await page.goto(`/plan/${plannedDate}`);
	await expect(item).toHaveCount(1);
});

test('an undo is still on offer when a new build is found', async ({ page }) => {
	const { plannedDate } = fixtureIds();
	await login(page);
	await page.goto(`/plan/${plannedDate}`);
	await page.route('**/__data.json*', answerFromNewBuild);
	const item = page.getByRole('button', {
		name: t('plan.openItem', { name: FIXTURE_PLANNED_MEAL })
	});
	const refreshed = page.waitForResponse(/__data\.json/);
	await item.click();
	await page.getByRole('dialog').getByRole('button', { name: de.plan.item.remove }).click();
	await refreshed;
	await expect(page.getByText(de.offline.stale)).toBeVisible();

	const restored = page.waitForResponse((r) => r.request().method() === 'POST');
	await page.getByRole('button', { name: de.common.undo }).click();
	expect((await restored).ok()).toBe(true);
	// The app reloads this page itself after an undo (loadAnew), so a reload here would race it; check the saved state in a second page.
	const second = await page.context().newPage();
	await second.goto(`/plan/${plannedDate}`);
	await expect(
		second.getByRole('button', { name: t('plan.openItem', { name: FIXTURE_PLANNED_MEAL }) })
	).toHaveCount(1);
});
