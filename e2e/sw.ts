// Shared steps for the specs that run with the service worker active (the default
// `serviceWorkers: 'allow'`). Not a spec: only `*.e2e.ts` files run.
import { expect, type Page } from '@playwright/test';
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

/** Names of the worker's data caches (`data-<version>`). */
export const dataCaches = (page: Page) =>
	page.evaluate(async () => (await caches.keys()).filter((key) => key.startsWith('data-')));

/** Path (with query) of every entry in the worker's data caches. */
export const cachedPaths = (page: Page) =>
	page.evaluate(async () => {
		const paths: string[] = [];
		for (const name of await caches.keys()) {
			if (!name.startsWith('data-')) continue;
			const cache = await caches.open(name);
			for (const request of await cache.keys()) {
				const url = new URL(request.url);
				paths.push(url.pathname + url.search);
			}
		}
		return paths.sort();
	});
