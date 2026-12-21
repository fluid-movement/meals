import Database from 'better-sqlite3';
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { countPendingMigrations, openAppDb, resolveMigrationsFolder } from './migrate';
import type { Db } from './index';

let dataDir: string;
const opened: Db[] = [];
const migrationsFolder = resolveMigrationsFolder();
const now = new Date('2026-12-21T10:15:00.000Z');

function open(opts: { allowEmptyDb?: boolean; migrationsFolder?: string; now?: Date } = {}) {
	const db = openAppDb({
		dataDir,
		allowEmptyDb: opts.allowEmptyDb ?? false,
		migrationsFolder: opts.migrationsFolder ?? migrationsFolder,
		now: opts.now ?? now
	});
	opened.push(db);
	return db;
}

function closeAll() {
	for (const db of opened.splice(0)) if (db.$client.open) db.$client.close();
}

/** Copy of the real migrations plus one extra additive migration, so the DB has a pending one. */
function migrationsWithExtra(): string {
	const dir = mkdtempSync(join(tmpdir(), 'meal-inspo-migrations-'));
	cpSync(migrationsFolder, dir, { recursive: true });
	const journalPath = join(dir, 'meta', '_journal.json');
	const journal = JSON.parse(readFileSync(journalPath, 'utf8')) as {
		entries: { idx: number; version: string; when: number; tag: string; breakpoints: boolean }[];
	};
	const last = journal.entries[journal.entries.length - 1];
	const tag = '9999_test_extra';
	journal.entries.push({ ...last, idx: last.idx + 1, when: last.when + 1, tag });
	writeFileSync(journalPath, JSON.stringify(journal));
	writeFileSync(
		join(dir, `${tag}.sql`),
		'CREATE TABLE `test_extra` (`id` text PRIMARY KEY NOT NULL);'
	);
	return dir;
}

beforeEach(() => {
	dataDir = join(mkdtempSync(join(tmpdir(), 'meal-inspo-data-')), 'data');
});
afterEach(() => {
	closeAll();
	rmSync(join(dataDir, '..'), { recursive: true, force: true });
});

describe('openAppDb', () => {
	it('refuses to create a fresh DB without ALLOW_EMPTY_DB', () => {
		expect(() => open()).toThrow(/ALLOW_EMPTY_DB=1/);
		expect(existsSync(join(dataDir, 'app.db'))).toBe(false);
	});

	it('creates and migrates a fresh DB with ALLOW_EMPTY_DB, and restarts without the flag', () => {
		const db = open({ allowEmptyDb: true });
		expect(countPendingMigrations(db, migrationsFolder)).toBe(0);
		db.$client
			.prepare("insert into household (id, name, created_at) values ('h1', 'Home', 0)")
			.run();
		closeAll();

		const again = open();
		expect(again.$client.prepare('select name from household').get()).toEqual({ name: 'Home' });
		// a fresh DB and a DB with nothing pending take no snapshot
		expect(existsSync(join(dataDir, 'backups'))).toBe(false);
	});

	it('snapshots an existing DB before pending migrations and keeps the last 5', () => {
		open({ allowEmptyDb: true });
		closeAll();
		const backups = join(dataDir, 'backups');
		mkdirSync(backups);
		for (let i = 1; i <= 6; i++) {
			writeFileSync(join(backups, `pre-migrate-2026010${i}T000000000Z.db`), '');
		}
		const extra = migrationsWithExtra();
		try {
			const db = open({ migrationsFolder: extra });
			expect(countPendingMigrations(db, extra)).toBe(0);

			const files = readdirSync(backups).sort();
			expect(files).toEqual([
				'pre-migrate-20260103T000000000Z.db',
				'pre-migrate-20260104T000000000Z.db',
				'pre-migrate-20260105T000000000Z.db',
				'pre-migrate-20260106T000000000Z.db',
				'pre-migrate-20261221T101500000Z.db'
			]);

			// the snapshot holds the pre-migration state
			const snapshot = new Database(join(backups, 'pre-migrate-20261221T101500000Z.db'));
			try {
				const hasExtra = snapshot
					.prepare("select 1 from sqlite_master where name = 'test_extra'")
					.get();
				expect(hasExtra).toBeUndefined();
				expect(
					snapshot.prepare("select 1 from sqlite_master where name = 'meal'").get()
				).toBeTruthy();
			} finally {
				snapshot.close();
			}
		} finally {
			rmSync(extra, { recursive: true, force: true });
		}
	});
});
