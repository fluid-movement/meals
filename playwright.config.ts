import { defineConfig } from '@playwright/test';
import { E2E_DATABASE_URL, E2E_SECRET, E2E_TIMEZONE } from './e2e/user';

// Global setup recreates, migrates and seeds the e2e database (e2e/fixture.ts). The web server is
// a project server, so Playwright starts it after global setup.
export default defineConfig({
	globalSetup: './e2e/global-setup.ts',
	testMatch: '**/*.e2e.{ts,js}',
	use: { baseURL: 'http://localhost:4173', timezoneId: E2E_TIMEZONE },
	projects: [
		{
			name: 'chromium',
			testIgnore: '**/undo.e2e.ts',
			webServer: {
				command: 'pnpm run build && node build',
				url: 'http://localhost:4173/healthz',
				env: {
					PORT: '4173',
					ORIGIN: 'http://localhost:4173',
					DATABASE_URL: E2E_DATABASE_URL,
					BETTER_AUTH_SECRET: E2E_SECRET,
					APP_TIMEZONE: E2E_TIMEZONE,
					// No proxy sets x-real-ip here, so all e2e sign-ins share one rate-limit bucket.
					SIGN_IN_RATE_LIMIT_MAX: '1000'
				}
			}
		},
		// Removes and restores the fixture's planned item, which other specs read in parallel, so
		// it runs after them (on the same web server).
		{ name: 'after', testMatch: '**/undo.e2e.ts', dependencies: ['chromium'] }
	]
});
