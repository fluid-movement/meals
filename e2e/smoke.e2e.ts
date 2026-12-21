import { expect, test } from '@playwright/test';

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
