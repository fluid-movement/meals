import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { createDb, type Db } from '../db/index';
import { resolveMigrationsFolder } from '../db/migrate';

export type TestDb = { db: Db; dir: string; path: string; cleanup: () => void };

/** Throwaway SQLite file with the real migrations applied. Call cleanup() in afterEach. */
export function createTestDb(): TestDb {
	const dir = mkdtempSync(join(tmpdir(), 'meal-inspo-test-'));
	const path = join(dir, 'app.db');
	const db = createDb(path);
	migrate(db, { migrationsFolder: resolveMigrationsFolder() });
	return {
		db,
		dir,
		path,
		cleanup: () => {
			db.$client.close();
			rmSync(dir, { recursive: true, force: true });
		}
	};
}
