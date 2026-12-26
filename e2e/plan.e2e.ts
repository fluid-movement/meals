// The "plan a meal" flow (AGENTS.md): plan two meals into one slot, reorder them from the item
// sheet (the day card has no reorder buttons) and keep the order after a reload; and reorder with
// the keyboard. The list of days starts today and grows below.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { de, t } from '../src/lib/i18n/de';
import { formatLongDate } from '../src/lib/i18n/format';
import { addDays, today } from '../src/lib/date';
import { fixtureIds } from './fixture';
import { E2E_TIMEZONE } from './user';
import { login } from './sw';

const slot = 'breakfast' as const;
// "{name} bearbeiten": the accessible name of a planned item's button.
const [, itemSuffix] = de.plan.openItem.split('{name}');

/** The planned meal names of the day card, in display order. */
async function plannedOrder(day: Locator): Promise<string[]> {
	const labels = await day
		.getByRole('button', { name: new RegExp(`${itemSuffix}$`) })
		.evaluateAll((els) => els.map((el) => el.getAttribute('aria-label') ?? ''));
	return labels.map((label) => label.slice(0, -itemSuffix.length));
}

async function planMeal(page: Page, day: Locator, name: string) {
	await day.getByRole('button', { name: t('plan.addTo', { slot: de.plan.slots[slot] }) }).click();
	const picker = page.getByRole('dialog');
	await picker.getByLabel(de.plan.picker.searchLabel).fill(name);
	await picker
		.locator('section')
		.filter({ has: page.getByRole('heading', { name: de.plan.picker.mealsHeading, exact: true }) })
		.getByRole('button', { name, exact: true })
		.click();
	await expect(picker).toBeHidden();
}

test('plan two meals into a slot and reorder them from the item sheet', async ({
	page
}, testInfo) => {
	// A day far from the other specs' plans, one per repeat.
	const date = addDays(today(E2E_TIMEZONE), 60 + testInfo.repeatEachIndex);
	const first = 'Pfannkuchen';
	const second = 'Käsespätzle';

	await login(page);
	await page.goto(`/plan/${date}`);
	const day = page.getByRole('region', { name: formatLongDate(date), exact: true });
	await expect(day).toBeVisible();
	expect(await plannedOrder(day)).toEqual([]);

	await planMeal(page, day, first);
	await expect.poll(() => plannedOrder(day)).toEqual([first]);
	await planMeal(page, day, second);
	await expect.poll(() => plannedOrder(day)).toEqual([first, second]);

	// Reordering lives in the item sheet only.
	await expect(day.getByRole('button', { name: de.plan.moveDown })).toHaveCount(0);
	await day.getByRole('button', { name: t('plan.openItem', { name: first }) }).click();
	const sheet = page.getByRole('dialog');
	const up = sheet.getByRole('button', { name: de.plan.moveUp });
	const down = sheet.getByRole('button', { name: de.plan.moveDown });
	await expect(up).toBeDisabled();
	await down.click();
	await expect.poll(() => plannedOrder(day)).toEqual([second, first]);
	// The sheet stays open and follows the new position.
	await expect(down).toBeDisabled();
	await expect(up).toBeEnabled();
	await page.keyboard.press('Escape');
	await expect(sheet).toBeHidden();

	await page.reload();
	await expect(day).toBeVisible();
	await expect.poll(() => plannedOrder(day)).toEqual([second, first]);
});

test('reordering with the keyboard keeps the focus on the button and the address', async ({
	page
}) => {
	const names = ['Gemüsepfanne', 'Hähnchencurry', 'Käsespätzle'];
	await login(page);
	const date = today(E2E_TIMEZONE);
	for (const name of names) {
		const response = await page.request.post('/plan?/plan', {
			form: { date, slot: 'snack', meal_id: fixtureIds().meals[name] },
			headers: { origin: new URL(page.url()).origin }
		});
		expect(response.ok()).toBe(true);
	}
	await page.goto('/plan');
	const day = page.getByRole('region', { name: formatLongDate(date), exact: true });
	const snacks = async () => (await plannedOrder(day)).filter((name) => names.includes(name));
	await expect.poll(snacks).toEqual(names);

	await day.getByRole('button', { name: t('plan.openItem', { name: names[0] }) }).click();
	const down = page.getByRole('dialog').getByRole('button', { name: de.plan.moveDown });
	await down.focus();
	await page.keyboard.press('Enter');
	await expect.poll(snacks).toEqual([names[1], names[0], names[2]]);
	await page.waitForTimeout(300);
	await expect(down).toBeFocused();
	await expect(page).toHaveURL('/plan');

	// Also on the last place, where the button is off: Enter then sends nothing.
	await page.keyboard.press('Enter');
	await expect.poll(snacks).toEqual([names[1], names[2], names[0]]);
	await expect(down).toBeDisabled();
	await page.waitForTimeout(300);
	await expect(down).toBeFocused();
	let sent = 0;
	page.on('request', (request) => {
		if (request.method() === 'POST') sent++;
	});
	await page.keyboard.press('Enter');
	await page.waitForTimeout(300);
	expect(sent).toBe(0);
});

test('more days are added below without a jump, and stay after a look at a day', async ({
	page
}) => {
	await login(page);
	const days = page.getByRole('main').getByRole('region');
	const more = page.getByRole('link', { name: t('plan.moreDays', { n: 7 }) });
	await expect(days).toHaveCount(7);
	await expect(days.first()).toHaveAccessibleName(formatLongDate(today(E2E_TIMEZONE)));
	await more.scrollIntoViewIfNeeded();
	const top = await page.evaluate(() => scrollY);
	expect(top).toBeGreaterThan(0);
	await more.click();
	await expect(days).toHaveCount(14);
	expect(await page.evaluate(() => scrollY)).toBeGreaterThanOrEqual(top);

	await days.last().getByRole('link').click();
	await expect(page).toHaveURL(/\/plan\/\d/);
	await page.goBack();
	await expect(days).toHaveCount(14);
});
