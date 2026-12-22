import { betterAuth } from 'better-auth/minimal';
import type { BetterAuthPlugin } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { username } from 'better-auth/plugins/username';
import type { Db } from './db/index';
import { redactValue } from './redact';
import {
	isValidUsername,
	normalizeUsername,
	USERNAME_MAX_LENGTH,
	USERNAME_MIN_LENGTH
} from './username';

export type RateLimitRule = { window: number; max: number };

export type CreateAuthOptions = {
	baseURL?: string;
	secret?: string;
	/** Rate limit for /sign-in/username per client IP. Defaults to 5 attempts per 60 s. */
	signInRateLimit?: RateLimitRule;
	/** Extra plugins, e.g. sveltekitCookies from the app wrapper (it must stay last). */
	plugins?: BetterAuthPlugin[];
};

/** Minimum password length, enforced by Better Auth and by the CLI. */
export const MIN_PASSWORD_LENGTH = 12;
/** Longer passwords can never log in, so the CLI refuses them too. */
export const MAX_PASSWORD_LENGTH = 128;

export const DEFAULT_SIGN_IN_RATE_LIMIT: RateLimitRule = { window: 60, max: 5 };

/**
 * Every Better Auth endpoint that could create or change a user, an account or a password.
 * Users and the household are managed only via the CLI. The auth hook additionally allowlists
 * the few endpoints the app needs (see route-guard.ts), so this is a second layer.
 */
export const DISABLED_AUTH_PATHS = [
	'/sign-in/email',
	'/sign-up/email',
	'/is-username-available',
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
		database: drizzleAdapter(db, { provider: 'pg' }),
		// Better Auth logs raw errors, which carry query params (session tokens).
		logger: {
			log: (level, message, ...args) => {
				const write =
					level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
				write(
					`${new Date().toISOString()} ${level.toUpperCase()} [Better Auth]:`,
					redactValue(message),
					...args.map((arg) => redactValue(arg))
				);
			}
		},
		// Kept for the password rules and disableSignUp. Its /sign-in/email endpoint is disabled;
		// users log in through the username plugin's /sign-in/username.
		emailAndPassword: {
			enabled: true,
			disableSignUp: true,
			minPasswordLength: MIN_PASSWORD_LENGTH,
			maxPasswordLength: MAX_PASSWORD_LENGTH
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
				'/sign-in/username': opts.signInRateLimit ?? DEFAULT_SIGN_IN_RATE_LIMIT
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
		plugins: [
			username({
				minUsernameLength: USERNAME_MIN_LENGTH,
				maxUsernameLength: USERNAME_MAX_LENGTH,
				usernameNormalization: normalizeUsername,
				usernameValidator: isValidUsername,
				validationOrder: { username: 'post-normalization' },
				// The display name is the core `name` column.
				displayUsername: false,
				immutableUsername: true
			}),
			...(opts.plugins ?? [])
		]
	});
}

export type Auth = ReturnType<typeof createAuth>;
export type AuthSession = Auth['$Infer']['Session'];
