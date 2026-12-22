import pg from 'pg';
import { drizzle, type NodePgDatabase, type NodePgQueryResultHKT } from 'drizzle-orm/node-postgres';
import type { PgDatabase } from 'drizzle-orm/pg-core';
import { FUZZY_CONNECTION_OPTIONS } from '../name-match';
import * as schema from './schema';

export type Schema = typeof schema;

/**
 * What data modules take: the app database or a transaction on it. Data modules never import a
 * global db: every data function takes a `db` argument.
 */
export type Db = PgDatabase<NodePgQueryResultHKT, Schema>;

/** A database that owns its connection pool (close it with `db.$client.end()`). */
export type AppDb = NodePgDatabase<Schema> & { $client: pg.Pool };

/** Pool size per process: two users, one instance; leaves room for the CLI and backups. */
export const DEFAULT_POOL_SIZE = 10;

/** Server-side limit per statement (waiting for a lock counts too). */
export const STATEMENT_TIMEOUT_MS = 30_000;
/** Client-side limit, for a server that no longer answers; later than the server's own. */
export const QUERY_TIMEOUT_MS = 35_000;

export type CreateDbOptions = { max?: number; connectionTimeoutMillis?: number };

/**
 * Opens a connection pool for the given postgres:// URL and returns the drizzle instance.
 * Connections are made lazily, on the first query.
 */
export function createDb(url: string, opts: CreateDbOptions = {}): AppDb {
	const pool = new pg.Pool({
		connectionString: url,
		max: opts.max ?? DEFAULT_POOL_SIZE,
		connectionTimeoutMillis: opts.connectionTimeoutMillis ?? 10_000,
		idleTimeoutMillis: 30_000,
		statement_timeout: STATEMENT_TIMEOUT_MS,
		query_timeout: QUERY_TIMEOUT_MS,
		// pg_trgm word_similarity threshold for the fuzzy name search
		options: FUZZY_CONNECTION_OPTIONS
	});
	// An idle client that loses its connection (e.g. Postgres restarts) must not crash the process;
	// the pool drops it and the next query opens a new one.
	pool.on('error', (error) => console.error('[db] idle connection error:', error.message));
	return drizzle(pool, { schema });
}
