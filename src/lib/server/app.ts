// The app's own DB and auth instances, wired from env. Created lazily on first use and never
// during `vite build`, so building needs no DATABASE_URL or secrets.
import { building } from '$app/env';
import {
	BETTER_AUTH_SECRET,
	DATABASE_URL,
	MIGRATIONS_DIR,
	ORIGIN,
	SIGN_IN_RATE_LIMIT_MAX
} from '$app/env/private';
import { getRequestEvent } from '$app/server';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { createAuth, DEFAULT_SIGN_IN_RATE_LIMIT, type Auth } from './auth';
import { createDb, type AppDb } from './db/index';
import { migrateDatabase, resolveMigrationsFolder } from './db/migrate';

let db: AppDb | undefined;
let auth: Auth | undefined;

function databaseUrl(): string {
	if (!DATABASE_URL) throw new Error('DATABASE_URL is not set (see .env.example).');
	return DATABASE_URL;
}

/** Startup: applies pending migrations (under an advisory lock), failing fast if unreachable. */
export async function migrateAppDb(): Promise<void> {
	await migrateDatabase(databaseUrl(), resolveMigrationsFolder(MIGRATIONS_DIR));
}

/** The app's connection pool; connections open lazily on the first query. */
export function getDb(): AppDb {
	if (building) throw new Error('getDb() must not be called during the build');
	db ??= createDb(databaseUrl());
	return db;
}

/** Closes the pool on shutdown, if it was ever opened. */
export async function closeAppDb(): Promise<void> {
	await db?.$client.end();
}

export function getAuth(): Auth {
	auth ??= createAuth(getDb(), {
		baseURL: ORIGIN,
		secret: BETTER_AUTH_SECRET,
		signInRateLimit: {
			window: DEFAULT_SIGN_IN_RATE_LIMIT.window,
			max: Number(SIGN_IN_RATE_LIMIT_MAX) || DEFAULT_SIGN_IN_RATE_LIMIT.max
		},
		plugins: [sveltekitCookies(getRequestEvent)] // must stay the last plugin
	});
	return auth;
}
