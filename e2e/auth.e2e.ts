import { expect, test } from '@playwright/test';
import { E2E_USER } from './user';

test('login redirects back to the original page, logout ends the session', async ({ page }) => {
	await page.goto('/meals?x=1');
	await expect(page).toHaveURL('/login?redirectTo=%2Fmeals%3Fx%3D1');

	await page.getByLabel('Benutzername').fill(E2E_USER.username.toUpperCase());
	await page.getByLabel('Passwort').fill('wrong password');
	await page.getByRole('button', { name: 'Anmelden' }).click();
	await expect(page.getByRole('alert')).toBeVisible();

	await page.getByLabel('Passwort').fill(E2E_USER.password);
	await page.getByRole('button', { name: 'Anmelden' }).click();
	await expect(page).toHaveURL('/meals?x=1');

	await page.goto('/');
	await expect(page).toHaveURL('/plan');
	await page.getByRole('button', { name: 'Mehr-Menü' }).click();
	await page.getByRole('menuitem', { name: 'Abmelden' }).click();
	await expect(page).toHaveURL('/login');

	await page.goto('/');
	await expect(page).toHaveURL('/login');

	// Without a return target, signing in lands on the plan.
	await page.getByLabel('Benutzername').fill(E2E_USER.username);
	await page.getByLabel('Passwort').fill(E2E_USER.password);
	await page.getByRole('button', { name: 'Anmelden' }).click();
	await expect(page).toHaveURL('/plan');
});
