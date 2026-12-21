import { createHash } from 'node:crypto';
import { databaseUrl, testServerUrl } from '../src/lib/server/test/pg';

/** The login user that e2e/global-setup.ts seeds into the e2e database. */
export const E2E_USER = {
	username: 'e2e',
	password: 'e2e-password-123',
	name: 'E2E'
};

export const E2E_SECRET = 'e2e-test-secret-0123456789abcdef0123';

/** The app's timezone in e2e; "today" in the fixture uses the same one. */
export const E2E_TIMEZONE = 'Europe/Berlin';

/** Postgres server for e2e: TEST_DATABASE_URL, default the compose database (`pnpm db:up`). */
export const E2E_SERVER_URL = testServerUrl();

/**
 * One e2e database per checkout (name derived from the path), dropped and recreated on every
 * run, so parallel worktrees on the same Postgres do not share it.
 */
export const E2E_DATABASE = `mi_e2e_${createHash('sha256').update(process.cwd()).digest('hex').slice(0, 10)}`;

export const E2E_DATABASE_URL = databaseUrl(E2E_SERVER_URL, E2E_DATABASE);
