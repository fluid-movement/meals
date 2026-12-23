// What must survive a save, a refresh, an ended session and a new build of the app, with the service
// worker active.
import { expect, test } from '@playwright/test';
import { de, t } from '../src/lib/i18n/de';
import { addDays, today } from '../src/lib/date';
import { FIXTURE_PLANNED_MEAL } from './fixture';
import { answerFromNewBuild, cachedPaths, expectControlled, focusWindow, login } from './sw';
import { E2E_TIMEZONE } from './user';

test('a heart is in the offline copy without another tap', async ({ page, context }) => {
	await login(page);
	await expectControlled(page);
	await page.goto('/meals');
	await expect.poll(() => cachedPaths(page)).toContain('/meals');
	const label = t('meals.like', { name: 'Käsespätzle' });
	const heart = page.getByRole('button', { name: label });
	const after = String((await heart.getAttribute('aria-pressed')) !== 'true');
	const saved = () =>
		page.evaluate(async (label) => {
			const copy = await (await caches.open('data-pages')).match('/meals');
			const html = new DOMParser().parseFromString(await copy!.text(), 'text/html');
			const hearts = [...html.querySelectorAll('button[aria-pressed]')];
			return hearts.find((x) => x.ariaLabel === label)?.ariaPressed;
		}, label);
	await heart.click();
	await expect(heart).toHaveAttribute('aria-pressed', after);
	await expect.poll(saved).toBe(after);
	await context.setOffline(true);
	await page.reload();
	await expect(page.getByText(de.offline.stale)).toBeVisible();
	await expect(heart).toHaveAttribute('aria-pressed', after);
});

test('typed text survives a refresh, and the login link opens beside it', async ({
	page,
	context
}) => {
	await login(page);
	await expectControlled(page);
	await page
		.getByRole('button', { name: t('plan.openItem', { name: FIXTURE_PLANNED_MEAL }) })
		.click();
	const sheet = page.getByRole('dialog');
	const note = sheet.getByLabel(de.plan.item.note);
	await note.fill('mit Reis');

	// The refresh uses the answer it has checked: one more request would fail and lose the page.
	let asked = 0;
	await context.route('**/plan/__data.json*', (route) =>
		asked++ ? route.abort() : route.continue()
	);
	await focusWindow(page);
	await expect.poll(() => asked).toBeGreaterThan(0);
	await page.waitForTimeout(500);
	await expect(note).toHaveValue('mit Reis');
	await context.unroute('**/plan/__data.json*');

	// A proxy's 404 while the app restarts is no answer.
	await context.route('**/plan/__data.json*', (route) =>
		route.fulfill({ status: 404, contentType: 'text/plain', body: '404 page not found' })
	);
	await focusWindow(page);
	await expect(page.getByText(de.offline.stale)).toBeVisible();
	await expect(note).toHaveValue('mit Reis');
	await expect(page).toHaveURL('/plan');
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
	await expect(note).toHaveValue('mit Reis');
	await expect(page).toHaveURL('/plan');
	await login(loginPage);
	await focusWindow(page);
	await expect(loginToast).toHaveCount(0);
	await expect(note).toHaveValue('mit Reis');
});

test('a new build waits for typed text, then comes by itself', async ({ page, context }) => {
	await login(page);
	await expectControlled(page);
	await page.evaluate(() => Object.assign(window, { sameDocument: true }));
	const sameDocument = () => page.evaluate(() => 'sameDocument' in window);
	await context.route('**/plan/__data.json*', answerFromNewBuild);
	await page
		.getByRole('button', { name: t('plan.openItem', { name: FIXTURE_PLANNED_MEAL }) })
		.click();
	const note = page.getByRole('dialog').getByLabel(de.plan.item.note);
	await note.fill('mit Reis');
	await focusWindow(page);
	await expect(page.getByText(de.offline.stale)).toBeVisible();
	await expect(note).toHaveValue('mit Reis');
	expect(await sameDocument()).toBe(true);

	await page.keyboard.press('Escape');
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await focusWindow(page);
	await expect.poll(() => sameDocument().catch(() => true)).toBe(false);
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

test('a refused meal brings the first wrong field into focus and on the screen', async ({
	page
}) => {
	await page.setViewportSize({ width: 375, height: 667 });
	await login(page);
	await page.getByRole('link', { name: de.nav.meals, exact: true }).click();
	await page.getByRole('link', { name: de.meals.newShort }).click();
	await page.getByRole('button', { name: de.meals.fields.moreDetails }).click();
	await page.getByLabel(t('meals.fields.url', { n: 1 })).fill('kein-link');
	await page.getByRole('button', { name: de.common.save, exact: true }).click();

	const name = page.getByLabel(de.meals.fields.name, { exact: true });
	await expect(page.getByText(de.meals.errors.form)).toBeVisible();
	await expect(name).toBeFocused();
	await expect(name).toBeInViewport({ ratio: 1 });
});
