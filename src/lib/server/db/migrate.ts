import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { createDb, type Db } from './index';

export const DB_FILE_NAME = 'app.db';
export const BACKUP_DIR_NAME = 'backups';
export const KEEP_SNAPSHOTS = 5;

/** Absolute migrations folder: MIGRATIONS_DIR if given, else `<app root>/drizzle` (the cwd). */
export function resolveMigrationsFolder(migrationsDir?: string): string {
	return resolve(migrationsDir || join(process.cwd(), 'drizzle'));
}

/** Number of journal entries that have no row in __drizzle_migrations yet. */
export function countPendingMigrations(db: Db, migrationsFolder: string): number {
	const journal = JSON.parse(
		readFileSync(join(migrationsFolder, 'meta', '_journal.json'), 'utf8')
	) as { entries: unknown[] };
	const client = db.$client;
	const table = client
		.prepare("select 1 from sqlite_master where type = 'table' and name = '__drizzle_migrations'")
		.get();
	const applied = table
		? (client.prepare('select count(*) as n from __drizzle_migrations').get() as { n: number }).n
		: 0;
	return Math.max(0, journal.entries.length - applied);
}

function snapshotStamp(now: Date): string {
	// 2026-12-21T10:15:00.123Z -> 20261221T101500123Z (sortable, filename-safe)
	return now.toISOString().replace(/[-:.]/g, '');
}

/** VACUUM INTO a snapshot under `<dataDir>/backups` and keep only the newest KEEP_SNAPSHOTS. */
export function snapshotBeforeMigrate(db: Db, dataDir: string, now: Date): string {
	const dir = join(dataDir, BACKUP_DIR_NAME);
	mkdirSync(dir, { recursive: true });
	const target = join(dir, `pre-migrate-${snapshotStamp(now)}.db`);
	db.$client.prepare('VACUUM INTO ?').run(target);

	const snapshots = readdirSync(dir)
		.filter((name) => /^pre-migrate-.+\.db$/.test(name))
		.sort();
	for (const old of snapshots.slice(0, -KEEP_SNAPSHOTS)) {
		rmSync(join(dir, old), { force: true });
	}
	return target;
}

export type OpenAppDbOptions = {
	dataDir: string;
	allowEmptyDb: boolean;
	migrationsFolder: string;
	now: Date;
};

/**
 * Startup: opens DATA_DIR/app.db, refusing to create a fresh DB unless allowEmptyDb is set
 * (protects against a missing volume mount), snapshots an existing DB before pending
 * migrations, then applies them.
 */
export function openAppDb({ dataDir, allowEmptyDb, migrationsFolder, now }: OpenAppDbOptions): Db {
	const dbPath = join(dataDir, DB_FILE_NAME);
	const exists = existsSync(dbPath);
	if (!exists && !allowEmptyDb) {
		throw new Error(
			`Database ${dbPath} does not exist. Refusing to create an empty database: check that the ` +
				`DATA_DIR volume is mounted, or set ALLOW_EMPTY_DB=1 to create a fresh one.`
		);
	}
	mkdirSync(dataDir, { recursive: true });
	const db = createDb(dbPath);
	try {
		if (exists && countPendingMigrations(db, migrationsFolder) > 0) {
			snapshotBeforeMigrate(db, dataDir, now);
		}
		migrate(db, { migrationsFolder });
	} catch (error) {
		db.$client.close();
		throw error;
	}
	return db;
}
