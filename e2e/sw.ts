// Shared steps for the specs that run with the service worker active (the default
// `serviceWorkers: 'allow'`). Not a spec: only `*.e2e.ts` files run.
import { expect, type Page, type Route } from '@playwright/test';
import { E2E_USER } from './user';

/** Signs in as the fixture user and waits for the home page. */
export async function login(page: Page): Promise<void> {
	await page.goto('/login');
	await page.getByLabel('Benutzername').fill(E2E_USER.username);
	await page.getByLabel('Passwort').fill(E2E_USER.password);
	await page.getByRole('button', { name: 'Anmelden' }).click();
	await expect(page).toHaveURL('/plan');
}

const isControlled = (page: Page) =>
	page.evaluate(async () => {
		await navigator.serviceWorker.ready;
		return navigator.serviceWorker.controller !== null;
	});

/**
 * Asserts the service worker controls the page, so no step runs against an uncontrolled page.
 * The first load registers the worker; `clients.claim` usually takes the page over, else a
 * reload does.
 */
export async function expectControlled(page: Page): Promise<void> {
	if (!(await isControlled(page))) await page.reload();
	expect(await isControlled(page)).toBe(true);
}

/**
 * Fires the window's focus event. The app handles at most one per 2 s and drops the others, so
 * this waits first; the caller then waits for a visible effect or a request.
 */
export async function focusWindow(page: Page): Promise<void> {
	await page.waitForTimeout(2100);
	await page.evaluate(() => window.dispatchEvent(new Event('focus')));
}

/** For a data request: the server answers as if a new build of the app had been deployed. */
export async function answerFromNewBuild(route: Route): Promise<void> {
	const response = await route.fetch();
	await route.fulfill({
		response,
		headers: { ...response.headers(), 'x-sveltekit-version': '1' }
	});
}

/** Path (with query) of every page the worker has saved (cache `data-pages`). */
export const cachedPaths = (page: Page) =>
	page.evaluate(async () => {
		if (!(await caches.has('data-pages'))) return [];
		const saved = await (await caches.open('data-pages')).keys();
		return saved.map(({ url }) => new URL(url).pathname + new URL(url).search).sort();
	});
