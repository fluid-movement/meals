import { expect, test } from '@playwright/test';
import { de } from '../src/lib/i18n/de.ts';
import { E2E_USER } from './user';

test('healthz answers ok without a session', async ({ request }) => {
	const response = await request.get('/healthz');
	expect(response.status()).toBe(200);
	expect(await response.text()).toBe('ok');
});

test('home page without a session shows the login page', async ({ page }) => {
	const response = await page.goto('/');
	expect(response?.status()).toBe(200);
	await expect(page).toHaveURL('/login');
	await expect(page.locator('h1')).toBeVisible();
});

test('pages carry the headers that forbid framing and sniffing', async ({ page }) => {
	const response = await page.goto('/login');
	const headers = response!.headers();
	for (const directive of ["frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'"]) {
		expect(headers['content-security-policy']).toContain(directive);
	}
	expect(headers['x-content-type-options']).toBe('nosniff');
});

test('an unknown page shows the styled 404 with a way back to the plan', async ({ page }) => {
	await page.goto('/login');
	await page.getByLabel('Benutzername').fill(E2E_USER.username);
	await page.getByLabel('Passwort').fill(E2E_USER.password);
	await page.getByRole('button', { name: 'Anmelden' }).click();
	await expect(page).toHaveURL('/plan');

	const response = await page.goto('/definitely-missing');
	expect(response?.status()).toBe(404);
	await expect(page.getByRole('heading', { name: de.errors.notFound })).toBeVisible();
	await page.getByRole('link', { name: de.errorPage.toPlan }).click();
	await expect(page).toHaveURL('/plan');
});
