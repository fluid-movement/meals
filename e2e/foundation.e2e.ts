// What a save must keep when the connection or the session is gone. Without the service worker:
// it would answer a failing data request from its cache.
import { expect, test } from '@playwright/test';
import { de, t } from '../src/lib/i18n/de';
import { addDays, today } from '../src/lib/date';
import { FIXTURE_PLANNED_MEAL } from './fixture';
import { focusWindow, login } from './sw';
import { E2E_TIMEZONE } from './user';

test.use({ serviceWorkers: 'block' });

test('typed text survives a refresh, and the login link opens beside it', async ({
	page,
	context
}) => {
	await login(page);
	await page
		.getByRole('button', { name: t('plan.openItem', { name: FIXTURE_PLANNED_MEAL }) })
		.click();
	const sheet = page.getByRole('dialog');
	const note = sheet.getByLabel(de.plan.item.note);
	await note.fill('mit Reis');

	// The refresh uses the answer it has checked: one more request would fail and lose the page.
	let asked = 0;
	await context.route('**/plan/__data.json*', (route) =>
		// The focus check of today's page freshness, then the refresh.
		++asked > 2 ? route.abort() : route.continue()
	);
	await focusWindow(page);
	await expect.poll(() => asked).toBeGreaterThan(1);
	await page.waitForTimeout(500);
	await expect(note).toHaveValue('mit Reis');
	await context.unroute('**/plan/__data.json*');

	// The message lies over this sheet, where a tap never counts as outside. Beside a lower sheet
	// or a dialog it does, so move it there.
	await page.addStyleTag({
		content: '[data-sonner-toaster] { top: 8rem !important; bottom: auto !important; }'
	});
	await context.clearCookies();
	await sheet.getByRole('button', { name: de.plan.item.save, exact: true }).click();
	const loginToast = page.locator('[data-sonner-toast]').filter({ hasText: de.login.expired });
	const opened = context.waitForEvent('page');
	await loginToast.getByRole('button', { name: de.login.submit }).click();
	const loginPage = await opened;
	await expect(loginPage).toHaveURL(/\/login$/);
	await page.waitForTimeout(500); // a closing sheet keeps its text while it animates out
	await expect(note).toHaveValue('mit Reis');
	await expect(page).toHaveURL('/plan');

	// Back without signing in, the message returns; after signing in there, a refresh ends it.
	await focusWindow(page);
	await expect(loginToast).toBeVisible();
	await login(loginPage);
	await focusWindow(page);
	await expect(loginToast).toHaveCount(0);
	await expect(note).toHaveValue('mit Reis');
});

test('a double tap plans once, and a lost answer still shows what was stored', async ({
	page
}, testInfo) => {
	// A day far from the other specs' plans, one per repeat.
	const date = addDays(today(E2E_TIMEZONE), 80 + testInfo.repeatEachIndex);
	await login(page);
	await page.goto(`/plan/${date}`);
	const pick = async (name: string) => {
		await page
			.getByRole('button', { name: t('plan.addTo', { slot: de.plan.slots.lunch }) })
			.click();
		return page
			.getByRole('dialog')
			.locator('section')
			.filter({
				has: page.getByRole('heading', { name: de.plan.picker.mealsHeading, exact: true })
			})
			.getByRole('button', { name, exact: true });
	};
	const planned = (name: string) =>
		page.getByRole('button', { name: t('plan.openItem', { name }) });

	const tap = async () => {
		await page.mouse.down();
		await page.mouse.up();
	};
	await (await pick('Rindergulasch')).hover();
	await tap();
	await tap();
	await expect(page.getByText(de.plan.toast.planned)).toBeVisible();
	// Once more while the sheet closes.
	await tap();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await page.reload();
	await expect(planned('Rindergulasch')).toHaveCount(1);

	await page.route(/\?\/plan$/, async (route) => {
		if (route.request().method() !== 'POST') return route.continue();
		await route.fetch();
		await route.fulfill({ status: 504, contentType: 'text/html', body: 'Gateway Timeout' });
	});
	await (await pick('Ofenkartoffeln')).click();
	await expect(page.getByText(de.errors.lost)).toBeVisible();
	await expect(planned('Ofenkartoffeln')).toHaveCount(1);
});
