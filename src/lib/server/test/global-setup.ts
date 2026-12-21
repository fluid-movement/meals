// Vitest global setup of the `server` project: creates one template database per run with the
// real migrations applied; every test file clones it (see db.ts). Dropped again on teardown.
import type { TestProject } from 'vitest/node';
import { migrateDatabase, resolveMigrationsFolder } from '../db/migrate';
import {
	connectAdmin,
	databaseUrl,
	dropDatabase,
	quoteIdent,
	randomSuffix,
	testServerUrl
} from './pg';

declare module 'vitest' {
	export interface ProvidedContext {
		/** Name of this run's migrated template database. */
		testTemplateDb: string;
		/** Prefix of every per-file database of this run. */
		testDbPrefix: string;
	}
}

export default async function setup(project: TestProject) {
	const serverUrl = testServerUrl();
	const run = randomSuffix();
	const template = `mi_tpl_${run}`;
	const prefix = `mi_test_${run}_`;

	const admin = await connectAdmin(serverUrl);
	try {
		await admin.query(`create database ${quoteIdent(template)}`);
	} finally {
		await admin.end();
	}
	// migrateDatabase closes its connection: a template must have no open connections to be cloned.
	await migrateDatabase(databaseUrl(serverUrl, template), resolveMigrationsFolder());

	project.provide('testTemplateDb', template);
	project.provide('testDbPrefix', prefix);

	return async () => {
		const client = await connectAdmin(serverUrl);
		try {
			const { rows } = await client.query<{ datname: string }>(
				'select datname from pg_database where datname like $1',
				[`${prefix}%`]
			);
			for (const { datname } of rows) await dropDatabase(client, datname);
			await dropDatabase(client, template);
		} finally {
			await client.end();
		}
	};
}
