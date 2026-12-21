// The app's own DB and auth instances, wired from env. Created lazily on first use and never
// during `vite build`, so building needs no DATA_DIR or secrets.
import { building } from '$app/env';
import {
	ALLOW_EMPTY_DB,
	BETTER_AUTH_SECRET,
	DATA_DIR,
	MIGRATIONS_DIR,
	ORIGIN,
	SIGN_IN_RATE_LIMIT_MAX
} from '$app/env/private';
import { getRequestEvent } from '$app/server';
import { resolve } from 'node:path';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { createAuth, DEFAULT_SIGN_IN_RATE_LIMIT, type Auth } from './auth';
import type { Db } from './db/index';
import { openAppDb, resolveMigrationsFolder } from './db/migrate';

let db: Db | undefined;
let auth: Auth | undefined;

export function getDb(): Db {
	if (building) throw new Error('getDb() must not be called during the build');
	db ??= openAppDb({
		dataDir: resolve(DATA_DIR || './data'),
		allowEmptyDb: ALLOW_EMPTY_DB === '1',
		migrationsFolder: resolveMigrationsFolder(MIGRATIONS_DIR),
		now: new Date()
	});
	return db;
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
