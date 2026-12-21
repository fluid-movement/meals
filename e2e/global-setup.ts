import { join } from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { createAuth } from '../src/lib/server/auth';
import { createDb } from '../src/lib/server/db/index';
import { resolveMigrationsFolder } from '../src/lib/server/db/migrate';
import { seedUser } from '../src/lib/server/test/auth';
import { E2E_SECRET, E2E_USER } from './user';

/** Prepares the e2e DB: the schema, plus the login user (created through createAuth). */
export default async function globalSetup() {
	const dataDir = process.env.E2E_DATA_DIR;
	if (!dataDir) throw new Error('E2E_DATA_DIR is not set (see playwright.config.ts)');
	const db = createDb(join(dataDir, 'app.db'));
	try {
		migrate(db, { migrationsFolder: resolveMigrationsFolder() });
		const auth = createAuth(db, { baseURL: 'http://localhost:4173', secret: E2E_SECRET });
		await seedUser(auth, db, { ...E2E_USER, householdName: 'E2E household' });
	} finally {
		db.$client.close();
	}
}
