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
