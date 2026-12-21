import { defineEnvVars } from '@sveltejs/kit/env';

// All variables are optional here so `vite build` (and `docker build`) needs no env.
// Required values are validated at startup in hooks.server.ts `init`.
const optional = (value: string | undefined) => value;

export const variables = defineEnvVars({
	DATABASE_URL: {
		description:
			'PostgreSQL connection URL, e.g. `postgres://meal_inspo:meal_inspo@127.0.0.1:54329/meal_inspo` (the compose database). Required.',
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
