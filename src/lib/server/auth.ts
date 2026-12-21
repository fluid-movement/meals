import { betterAuth } from 'better-auth/minimal';
import type { BetterAuthPlugin } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import type { Db } from './db/index';

export type CreateAuthOptions = {
	baseURL?: string;
	secret?: string;
	/** Extra plugins, e.g. sveltekitCookies from the app wrapper (it must stay last). */
	plugins?: BetterAuthPlugin[];
};

/**
 * Better Auth factory. It imports no SvelteKit virtual modules, so the CLI and
 * `pnpm auth:schema` can load it; the app wraps it with its env in app.ts.
 */
export function createAuth(db: Db, opts: CreateAuthOptions = {}) {
	return betterAuth({
		baseURL: opts.baseURL,
		secret: opts.secret,
		database: drizzleAdapter(db, { provider: 'sqlite' }),
		emailAndPassword: { enabled: true },
		user: {
			additionalFields: {
				household_id: {
					type: 'string',
					required: true,
					input: false
				}
			}
		},
		plugins: opts.plugins ?? []
	});
}

export type Auth = ReturnType<typeof createAuth>;
