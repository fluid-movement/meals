import { defineEnvVars } from '@sveltejs/kit/env';

// All variables are optional here so `vite build` (and `docker build`) needs no env.
// Production values are validated at startup in hooks.server.ts `init`.
const optional = (value: string | undefined) => value;

export const variables = defineEnvVars({
	DATA_DIR: {
		description:
			'Directory for everything persistent; the DB is DATA_DIR/app.db. `/data` in Docker, `./data` locally.',
		schema: optional
	},
	ORIGIN: {
		description:
			'The app origin (base URL), e.g. `http://localhost:5173`. Must be https in production.',
		schema: optional
	},
	BETTER_AUTH_SECRET: {
		description:
			'Secret used to sign tokens, at least 32 characters with high entropy. See [Better Auth installation](https://www.better-auth.com/docs/installation).',
		schema: optional
	},
	ALLOW_EMPTY_DB: {
		description:
			'Set to `1` to allow creating a fresh DB when DATA_DIR/app.db is missing (first run, local dev, e2e).',
		schema: optional
	},
	MIGRATIONS_DIR: {
		description:
			'Absolute path of the drizzle migrations folder. Defaults to `<app root>/drizzle`.',
		schema: optional
	},
	SIGN_IN_RATE_LIMIT_MAX: {
		description: 'Sign-in attempts allowed per client IP per 60 s. Defaults to 5; e2e raises it.',
		schema: optional
	},
	APP_TIMEZONE: {
		description: 'IANA timezone used to determine "today", e.g. `Europe/Berlin`.',
		schema: optional
	}
});
