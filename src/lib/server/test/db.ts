// Real Postgres for data module tests, never mocked. Each test file gets its own database cloned
// from the run's migrated template (CREATE DATABASE ... TEMPLATE), and every test starts from
// empty tables. Call useTestDb() once at the top level of a spec file.
import { afterAll, beforeAll, beforeEach, inject } from 'vitest';
import { createDb, type AppDb } from '../db/index';
import {
	connectAdmin,
	databaseUrl,
	dropDatabase,
	quoteIdent,
	randomSuffix,
	testServerUrl
} from './pg';

export type TestDb = {
	/** The test file's database; valid inside tests and hooks. */
	readonly db: AppDb;
	/** Its postgres:// URL, e.g. for code that opens its own connection. */
	readonly url: string;
};

export function useTestDb(): TestDb {
	let db: AppDb | undefined;
	let url: string | undefined;
	let name: string | undefined;
	let truncate: string | undefined;
	let fresh = true;

	beforeAll(async () => {
		const serverUrl = testServerUrl();
		name = `${inject('testDbPrefix')}${randomSuffix()}`;
		const admin = await connectAdmin(serverUrl);
		try {
			await admin.query(
				`create database ${quoteIdent(name)} template ${quoteIdent(inject('testTemplateDb'))}`
			);
		} finally {
			await admin.end();
		}
		url = databaseUrl(serverUrl, name);
		db = createDb(url, { max: 4 });
		const { rows } = await db.$client.query<{ tablename: string }>(
			"select tablename from pg_tables where schemaname = 'public' order by tablename"
		);
		truncate = `truncate ${rows.map((r) => `"${r.tablename}"`).join(', ')} restart identity cascade`;
	});

	beforeEach(async () => {
		if (fresh) {
			fresh = false;
			return;
		}
		await db!.$client.query(truncate!);
	});

	afterAll(async () => {
		await db?.$client.end();
		if (!name) return;
		const admin = await connectAdmin();
		try {
			await dropDatabase(admin, name);
		} finally {
			await admin.end();
		}
	});

	return {
		get db() {
			if (!db)
				throw new Error('useTestDb(): the database is only available inside tests and hooks');
			return db;
		},
		get url() {
			if (!url)
				throw new Error('useTestDb(): the database is only available inside tests and hooks');
			return url;
		}
	};
}
