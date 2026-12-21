import { betterAuth } from 'better-auth/minimal';
import type { BetterAuthPlugin } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import type { Db } from './db/index';

export type RateLimitRule = { window: number; max: number };

export type CreateAuthOptions = {
	baseURL?: string;
	secret?: string;
	/** Rate limit for /sign-in/email per client IP. Defaults to 5 attempts per 60 s. */
	signInRateLimit?: RateLimitRule;
	/** Extra plugins, e.g. sveltekitCookies from the app wrapper (it must stay last). */
	plugins?: BetterAuthPlugin[];
};

/** Minimum password length, enforced by Better Auth and by the CLI. */
export const MIN_PASSWORD_LENGTH = 12;

export const DEFAULT_SIGN_IN_RATE_LIMIT: RateLimitRule = { window: 60, max: 5 };

/**
 * Every Better Auth endpoint that could create or change a user, an account or a password.
 * Users and the household are managed only via the CLI. The auth hook additionally allowlists
 * the few endpoints the app needs (see route-guard.ts), so this is a second layer.
 */
export const DISABLED_AUTH_PATHS = [
	'/sign-up/email',
	'/update-user',
	'/change-password',
	'/change-email',
	'/delete-user',
	'/delete-user/callback',
	'/set-password',
	'/request-password-reset',
	'/reset-password',
	'/reset-password/:token',
	'/verify-password',
	'/send-verification-email',
	'/verify-email',
	'/sign-in/social',
	'/link-social',
	'/unlink-account',
	'/callback/:id',
	'/get-access-token',
	'/refresh-token',
	'/account-info',
	'/list-accounts',
	'/update-session',
	'/revoke-session',
	'/revoke-sessions',
	'/revoke-other-sessions',
	'/list-sessions'
];

/**
 * Better Auth factory. It imports no SvelteKit virtual modules, so the CLI and
 * `pnpm auth:schema` can load it; the app wraps it with its env in app.ts.
 */
export function createAuth(db: Db, opts: CreateAuthOptions = {}) {
	return betterAuth({
		baseURL: opts.baseURL,
		secret: opts.secret,
		database: drizzleAdapter(db, { provider: 'sqlite' }),
		emailAndPassword: {
			enabled: true,
			disableSignUp: true,
			minPasswordLength: MIN_PASSWORD_LENGTH
		},
		session: {
			expiresIn: 60 * 60 * 24 * 30, // 30 days ...
			updateAge: 60 * 60 * 24 // ... sliding: refreshed at most once a day
		},
		rateLimit: {
			// Off outside production by default; login must always be limited.
			enabled: true,
			storage: 'memory', // one instance
			window: 60,
			max: 100,
			customRules: {
				'/sign-in/email': opts.signInRateLimit ?? DEFAULT_SIGN_IN_RATE_LIMIT
			}
		},
		advanced: {
			// Traefik (Coolify) sets x-real-ip to the peer address and overwrites any client value.
			ipAddress: { ipAddressHeaders: ['x-real-ip'] }
		},
		disabledPaths: DISABLED_AUTH_PATHS,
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
export type AuthSession = Auth['$Infer']['Session'];
