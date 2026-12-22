import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readMigrationFiles } from 'drizzle-orm/migrator';
import { afterAll, describe, expect, it } from 'vitest';
import {
	connectAdmin,
	databaseUrl,
	dropDatabase,
	quoteIdent,
	randomSuffix,
	testServerUrl
} from '../test/pg';
import { connectClient, isMigrated, migrateDatabase, resolveMigrationsFolder } from './migrate';

const migrationsFolder = resolveMigrationsFolder();
const created: string[] = [];
const folders: string[] = [];

/** An empty database (not the template), so the migrations really run. */
async function emptyDatabase(): Promise<string> {
	const name = `mi_migrate_${randomSuffix()}`;
	const admin = await connectAdmin();
	try {
		await admin.query(`create database ${quoteIdent(name)}`);
	} finally {
		await admin.end();
	}
	created.push(name);
	return databaseUrl(testServerUrl(), name);
}

afterAll(async () => {
	for (const folder of folders) await rm(folder, { recursive: true });
	const admin = await connectAdmin();
	try {
		for (const name of created) await dropDatabase(admin, name);
	} finally {
		await admin.end();
	}
});

describe('migrateDatabase', () => {
	it('migrates a fresh database once, even when several instances start at the same time', async () => {
		const url = await emptyDatabase();
		await Promise.all([
			migrateDatabase(url, migrationsFolder),
			migrateDatabase(url, migrationsFolder),
			migrateDatabase(url, migrationsFolder)
		]);
		// a restart with nothing pending is a no-op
		await migrateDatabase(url, migrationsFolder);

		const client = await connectClient(url);
		try {
			expect(await isMigrated(client)).toBe(true);
			const { rows } = await client.query<{ n: number }>(
				'select count(*)::int as n from drizzle.__drizzle_migrations'
			);
			expect(rows[0].n).toBe(readMigrationFiles({ migrationsFolder }).length);
		} finally {
			await client.end();
		}
	});

	it('reports an unmigrated database', async () => {
		const client = await connectClient(await emptyDatabase());
		try {
			expect(await isMigrated(client)).toBe(false);
		} finally {
			await client.end();
		}
	});

	it('fails fast with a clear message when the database is unreachable', async () => {
		// port 1 refuses connections immediately; the message never contains the password
		const url = 'postgres://someone:secret-pw@127.0.0.1:1/nowhere';
		const error = await migrateDatabase(url, migrationsFolder).catch((e: Error) => e);
		expect(error).toBeInstanceOf(Error);
		expect((error as Error).message).toMatch(
			/Cannot connect to the database at 127\.0\.0\.1:1\/nowhere \(connection refused\).*pnpm db:up/
		);
		expect((error as Error).message).not.toContain('secret-pw');
	});
});

describe('skipped migrations', () => {
	type Entry = { tag: string; when: number };
	const first = { tag: '0000_first', when: 1000 };
	const parallel = { tag: '0001_parallel', when: 2000 };
	const applied = { tag: '0002_applied', when: 3000 };
	const pending = { tag: '0003_pending', when: 4000 };

	/** A migrations folder in which every entry creates the table `t<when>`. */
	async function folderWith(entries: Entry[], comment = ''): Promise<string> {
		const folder = await mkdtemp(join(tmpdir(), 'mi-migrations-'));
		folders.push(folder);
		await mkdir(join(folder, 'meta'));
		await writeFile(join(folder, 'meta', '_journal.json'), JSON.stringify({ entries }));
		for (const { tag, when } of entries) {
			await writeFile(join(folder, `${tag}.sql`), `${comment}create table t${when} (id int);`);
		}
		return folder;
	}

	async function appTables(url: string): Promise<string[]> {
		const client = await connectClient(url);
		try {
			const { rows } = await client.query<{ tablename: string }>(
				"select tablename from pg_tables where schemaname = 'public' order by tablename"
			);
			return rows.map((row) => row.tablename);
		} finally {
			await client.end();
		}
	}

	it('stops the start, names the file and applies nothing', async () => {
		const url = await emptyDatabase();
		await migrateDatabase(url, await folderWith([first, applied]));
		const folder = await folderWith([first, parallel, applied, pending]);
		await expect(migrateDatabase(url, folder)).rejects.toThrow(
			/0001_parallel\.sql was never applied.*Generate it again with a newer date/
		);
		expect(await appTables(url)).toEqual(['t1000', 't3000']);
	});

	it('accepts a changed file and still applies what is pending', async () => {
		const url = await emptyDatabase();
		await migrateDatabase(url, await folderWith([first, applied]));
		await migrateDatabase(url, await folderWith([first, applied, pending], '-- reformatted\n'));
		expect(await appTables(url)).toEqual(['t1000', 't3000', 't4000']);
	});

	it('accepts an extra recorded migration, as after a rollback', async () => {
		const url = await emptyDatabase();
		await migrateDatabase(url, await folderWith([first, parallel, applied]));
		await migrateDatabase(url, await folderWith([first, applied]));
		await migrateDatabase(url, await folderWith([first]));
		expect(await appTables(url)).toEqual(['t1000', 't2000', 't3000']);
	});

	it('skips the check on a fresh database, also with an empty migrations table', async () => {
		const url = await emptyDatabase();
		await migrateDatabase(url, await folderWith([]));
		await migrateDatabase(url, await folderWith([first, parallel]));
		expect(await appTables(url)).toEqual(['t1000', 't2000']);
	});
});
