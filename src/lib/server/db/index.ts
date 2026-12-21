import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';

export type Schema = typeof schema;
export type Db = BetterSQLite3Database<Schema> & { $client: Database.Database };

/**
 * Opens a better-sqlite3 connection with the app's pragmas and returns the drizzle instance.
 * Data modules never import a global db: every data function takes a `db` argument.
 */
export function createDb(path: string): Db {
	const client = new Database(path);
	client.pragma('journal_mode = WAL');
	client.pragma('foreign_keys = ON');
	client.pragma('busy_timeout = 5000');
	return drizzle(client, { schema });
}
