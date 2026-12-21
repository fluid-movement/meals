import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

// One temp DATA_DIR per run; workers inherit it through the env instead of creating their own.
process.env.E2E_DATA_DIR ??= mkdtempSync(join(tmpdir(), 'meal-inspo-e2e-'));

export default defineConfig({
	webServer: {
		command: 'pnpm run build && node build',
		url: 'http://localhost:4173/healthz',
		env: {
			PORT: '4173',
			ORIGIN: 'http://localhost:4173',
			DATA_DIR: process.env.E2E_DATA_DIR,
			ALLOW_EMPTY_DB: '1',
			BETTER_AUTH_SECRET: 'e2e-test-secret-0123456789abcdef0123'
		}
	},
	use: { baseURL: 'http://localhost:4173' },
	globalSetup: './e2e/global-setup.ts',
	testMatch: '**/*.e2e.{ts,js}'
});
