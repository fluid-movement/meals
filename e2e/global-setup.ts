import { join } from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { createDb } from '../src/lib/server/db/index';
import { resolveMigrationsFolder } from '../src/lib/server/db/migrate';

/** Ensures the e2e DB schema exists. Only the schema: seeding the login user belongs to auth. */
export default function globalSetup() {
	const dataDir = process.env.E2E_DATA_DIR;
	if (!dataDir) throw new Error('E2E_DATA_DIR is not set (see playwright.config.ts)');
	const db = createDb(join(dataDir, 'app.db'));
	try {
		migrate(db, { migrationsFolder: resolveMigrationsFolder() });
	} finally {
		db.$client.close();
	}
}
