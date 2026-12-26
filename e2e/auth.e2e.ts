import { expect, test } from '@playwright/test';
import { de } from '../src/lib/i18n/de';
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

test('saving a new meal with an expired session keeps the input across the login', async ({
	page
}, testInfo) => {
	const name = `Abgelaufener Eintopf ${testInfo.repeatEachIndex}-${Date.now().toString(36)}`;
	const signIn = async () => {
		await page.getByLabel('Benutzername').fill(E2E_USER.username);
		await page.getByLabel('Passwort').fill(E2E_USER.password);
		await page.getByRole('button', { name: 'Anmelden' }).click();
	};
	await page.goto('/meals/new');
	await signIn();
	await expect(page).toHaveURL('/meals/new');

	const nameField = page.getByLabel(de.meals.fields.name, { exact: true });
	const notes = page.getByRole('textbox', { name: de.meals.fields.notes, exact: true });
	const save = page.getByRole('button', { name: de.common.save, exact: true });
	const toasts = page.locator('[data-sonner-toast]');
	await nameField.fill(name);
	await page.getByRole('button', { name: de.meals.fields.moreDetails }).click();
	await expect(notes).toHaveAttribute('contenteditable', 'true');
	await notes.click();
	await page.getByRole('button', { name: de.meals.fields.notesFormats.bold }).click();
	await page.keyboard.type('Mit viel Dill');

	await page.context().clearCookies();
	await save.click();
	await expect(page).toHaveURL('/login?redirectTo=%2Fmeals%2Fnew');
	await expect(toasts).toHaveCount(0);

	await signIn();
	await expect(page).toHaveURL('/meals/new');
	await expect(nameField).toHaveValue(name);
	await expect(notes).toHaveAttribute('contenteditable', 'true');
	await expect(notes).toHaveText('Mit viel Dill');
	await expect(notes.locator('strong')).toHaveText('Mit viel Dill');

	const saved = async () => {
		const response = await page.request.get('/settings/data/export?kind=meals');
		const { meals } = (await response.json()) as { meals: { name: string }[] };
		return meals.filter((meal) => meal.name === name).length;
	};
	expect(await saved()).toBe(0);
	await save.click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	await expect(toasts.filter({ hasText: de.meals.created })).toBeVisible();
	expect(await saved()).toBe(1);
	await expect(page.locator('main strong', { hasText: 'Mit viel Dill' })).toBeVisible();
});
