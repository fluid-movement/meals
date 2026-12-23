// The library's search and filters live in the address: typing, taps, nav link, back and old links.
import { expect, test, type Page } from '@playwright/test';
import { de, t } from '../src/lib/i18n/de';
import { fixtureIds } from './fixture';
import { answerFromNewBuild, login } from './sw';

const field = (page: Page) => page.getByRole('searchbox', { name: de.search.label });
const filterRow = (page: Page) =>
	page.getByRole('button', { name: new RegExp(`^${de.search.filters}`) });
const results = (page: Page) => page.getByRole('main').getByRole('listitem').getByRole('link');

test('search inputs follow the URL and Enter applies at once', async ({ page }) => {
	const input = field(page);
	const count = page.getByText(/^(\d+|1) Treffer$/);

	await login(page);
	await page.goto('/meals');
	await expect(count).toBeVisible();
	const total = async () => Number((await count.textContent())?.match(/\d+/)?.[0]);
	const unfiltered = await total();

	await input.pressSequentially('Suppe');
	await expect(page).toHaveURL(/\/meals\?q=Suppe$/);
	await expect(count).toHaveText(t('search.resultCount', { n: 2 }));

	// The nav link clears the filter, and the input with it.
	await page.getByRole('link', { name: de.nav.meals, exact: true }).click();
	await expect(page).toHaveURL(/\/meals$/);
	await expect(input).toHaveValue('');
	// Other specs add meals to the shared database meanwhile, so "all" means at least the earlier total.
	await expect(page.getByRole('link', { name: /Käsespätzle/ })).toBeVisible();
	expect(await total()).toBeGreaterThanOrEqual(unfiltered);

	await page.goBack();
	await expect(page).toHaveURL(/q=Suppe/);
	await expect(input).toHaveValue('Suppe');
	await page.goForward();
	await expect(page).toHaveURL(/\/meals$/);
	await expect(input).toHaveValue('');

	// Enter does not wait for the 300 ms pause.
	await input.fill('Linsen');
	await input.press('Enter');
	await expect(page).toHaveURL(/q=Linsen/, { timeout: 250 });
	await expect(input).toHaveValue('Linsen');
});

test('quick filter taps add up, and the way back from a meal keeps them', async ({ page }) => {
	const chip = (name: string) => page.getByRole('button', { name: new RegExp(`^${name}`) });
	const { tags } = fixtureIds();

	await login(page);
	await page.goto('/meals');
	await expect(filterRow(page)).toHaveAttribute('aria-expanded', 'false');
	await filterRow(page).click();
	await expect(chip('Vegetarisch')).toHaveAttribute('data-state', 'neutral');

	// Replies wait until the test lets them through.
	let release = () => {};
	const released = new Promise<void>((resolve) => (release = resolve));
	await page.route('**/meals/__data.json*', async (route) => {
		await released;
		// The second tap aborts the first request.
		await route.continue().catch(() => {});
	});

	await chip('Vegetarisch').click();
	await expect(chip('Vegetarisch')).toHaveAttribute('data-state', 'include');
	await expect(page).toHaveURL(/\/meals$/);
	await chip('Schnell').click();
	await expect(chip('Schnell')).toHaveAttribute('data-state', 'include');
	release();

	await expect(page).toHaveURL(`/meals?inc=${tags.Vegetarisch}&inc=${tags.Schnell}`);
	await expect(chip('Vegetarisch')).toHaveAttribute('data-state', 'include');
	await expect(chip('Schnell')).toHaveAttribute('data-state', 'include');
	await expect(filterRow(page)).toContainText(t('search.activeFilters', { n: 2 }));

	const both = `/meals?inc=${tags.Vegetarisch}&inc=${tags.Schnell}`;
	const names = [/Gemüsepfanne/, /Tomatensuppe/];
	await expect(results(page)).toHaveText(names);
	for (const back of [
		() => page.goBack(),
		() => page.getByRole('link', { name: de.common.back, exact: true }).click()
	]) {
		await results(page).first().click();
		await expect(page.getByRole('heading', { level: 1, name: 'Gemüsepfanne' })).toBeVisible();
		await back();
		await expect(page).toHaveURL(both);
		await expect(filterRow(page)).toContainText(t('search.activeFilters', { n: 2 }));
		await expect(results(page)).toHaveText(names);
	}
});

test('an old search link opens the library with the same filters', async ({ page }) => {
	const query = `?q=piz&inc=${fixtureIds().tags.Vegetarisch}&liked=1`;
	await login(page);
	await page.goto(`/search${query}`);
	await expect(page).toHaveURL(`/meals${query}`);
	await expect(field(page)).toHaveValue('piz');
	await expect(filterRow(page)).toContainText(t('search.activeFilters', { n: 2 }));
	await expect(results(page)).toHaveText([/Pizza Margherita/]);
});

test('a typed word survives a refresh right after a deploy', async ({ page, context }) => {
	await login(page);
	await page.goto('/meals');
	await expect(filterRow(page)).toBeVisible();
	await context.route('**/meals/__data.json*', answerFromNewBuild);
	const asked = page.waitForResponse((r) => r.url().includes('/meals/__data.json'));
	// The refresh starts before the word is in the address, and the field has lost the focus.
	await field(page).fill('Linsen');
	await page.evaluate(() => {
		(document.activeElement as HTMLElement).blur();
		window.dispatchEvent(new Event('focus'));
	});
	await asked;
	await expect(page).toHaveURL('/meals?q=Linsen');
	await expect(field(page)).toHaveValue('Linsen');
	await expect(results(page)).toHaveText([/Linsensuppe/]);
});
