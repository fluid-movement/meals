import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createDb, type Db } from '../lib/server/db/index';
import { CliError } from './commands';

/** Opens an existing, migrated DATA_DIR/app.db; never creates or migrates it. */
export function openExistingDb(dataDir: string): Db {
	const dbPath = join(resolve(dataDir), 'app.db');
	if (!existsSync(dbPath)) {
		throw new CliError(
			`Database ${dbPath} does not exist. Check DATA_DIR and the volume mount; the CLI never creates the database.`
		);
	}
	const db = createDb(dbPath);
	const tables = db.$client
		.prepare(
			"select name from sqlite_master where type = 'table' and name in ('user', 'household', '__drizzle_migrations')"
		)
		.all();
	if (tables.length < 3) {
		db.$client.close();
		throw new CliError(
			`Database ${dbPath} is not migrated. Start the app once so it applies migrations; the CLI never runs them.`
		);
	}
	return db;
}
