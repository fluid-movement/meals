import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

/** Session-level advisory lock key held while migrating, so concurrent starts run them once. */
export const MIGRATION_LOCK_KEY = 4_820_115_337;

/** Absolute migrations folder: MIGRATIONS_DIR if given, else `<app root>/drizzle` (the cwd). */
export function resolveMigrationsFolder(migrationsDir?: string): string {
	return resolve(migrationsDir || join(process.cwd(), 'drizzle'));
}

/** host:port/database of a postgres:// URL, without credentials, for error messages. */
export function describeDatabaseUrl(url: string): string {
	try {
		const u = new URL(url);
		return `${u.hostname}:${u.port || '5432'}${u.pathname}`;
	} catch {
		return '(unparseable DATABASE_URL)';
	}
}

/** A clear, credential-free message for a failed connection attempt. */
export function connectionErrorMessage(url: string, error: unknown): string {
	const e = error as { code?: string; message?: string };
	const reason =
		e?.code === 'ECONNREFUSED'
			? 'connection refused'
			: e?.code === 'ENOTFOUND' || e?.code === 'EAI_AGAIN'
				? 'host not found'
				: e?.code === '28P01'
					? 'password authentication failed'
					: e?.code === '3D000'
						? 'database does not exist'
						: (e?.message ?? String(error));
	return (
		`Cannot connect to the database at ${describeDatabaseUrl(url)} (${reason}). ` +
		`Check DATABASE_URL; locally, start Postgres with \`pnpm db:up\`.`
	);
}

/** Opens one connection, or throws an Error with a clear message. */
export async function connectClient(url: string, timeoutMs = 10_000): Promise<pg.Client> {
	const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: timeoutMs });
	try {
		await client.connect();
	} catch (error) {
		await client.end().catch(() => {});
		throw new Error(connectionErrorMessage(url, error), { cause: error });
	}
	return client;
}

/**
 * Drizzle applies only journal entries newer than the newest recorded one, so an entry from a
 * parallel branch with an older date is skipped silently. Throws when there is one. Only dates are
 * compared, never hashes; extra recorded rows (a rollback) are fine.
 */
async function assertNoSkippedMigration(client: pg.Client, migrationsFolder: string) {
	const { rows: tables } = await client.query<{ present: boolean }>(
		`select to_regclass('drizzle.__drizzle_migrations') is not null as present`
	);
	if (!tables[0].present) return;
	const { rows } = await client.query<{ created_at: string }>(
		'select created_at from drizzle.__drizzle_migrations where created_at is not null'
	);
	if (rows.length === 0) return;
	const recorded = new Set(rows.map((row) => Number(row.created_at))); // bigint arrives as text
	const newest = Math.max(...recorded);

	const journal = JSON.parse(
		await readFile(join(migrationsFolder, 'meta', '_journal.json'), 'utf8')
	) as { entries: { tag: string; when: number }[] };
	const skipped = journal.entries.filter(({ when }) => when < newest && !recorded.has(when));
	if (skipped.length === 0) return;
	throw new Error(
		`Skipped migration: ${skipped.map(({ tag }) => `${tag}.sql`).join(', ')} was never applied, ` +
			'but a newer migration was, so drizzle would skip it silently. Generate it again with a ' +
			'newer date: remove its .sql file, snapshot and journal entry, then run `pnpm db:generate`.'
	);
}

/**
 * Startup: applies pending drizzle migrations under a session-level advisory lock, so several
 * instances starting at once (rolling updates) migrate exactly once. Fails fast with a clear
 * message when the database is unreachable or a migration was skipped.
 */
export async function migrateDatabase(url: string, migrationsFolder: string): Promise<void> {
	const client = await connectClient(url);
	try {
		await client.query('select pg_advisory_lock($1)', [MIGRATION_LOCK_KEY]);
		try {
			await assertNoSkippedMigration(client, migrationsFolder);
			await migrate(drizzle(client), { migrationsFolder });
		} finally {
			await client.query('select pg_advisory_unlock($1)', [MIGRATION_LOCK_KEY]);
		}
	} finally {
		await client.end();
	}
}

/** True when the app tables and the drizzle migrations table exist (the app has started once). */
export async function isMigrated(client: Pick<pg.ClientBase, 'query'>): Promise<boolean> {
	const { rows } = await client.query<{ n: number }>(
		`select count(*)::int as n from (
			select to_regclass('public.user') as t
			union all select to_regclass('public.household')
			union all select to_regclass('drizzle.__drizzle_migrations')
		) r where t is not null`
	);
	return rows[0].n === 3;
}
