import type { Handle, HandleServerError, ServerInit } from '@sveltejs/kit/hooks';
import { sequence } from '@sveltejs/kit/hooks';
import { building, dev } from '$app/env';
import { APP_TIMEZONE, BETTER_AUTH_SECRET, DATABASE_URL, ORIGIN } from '$app/env/private';
import { closeAppDb, getAuth, migrateAppDb } from '#lib/server/app.ts';
import { createAuthHandle } from '#lib/server/auth-handle.ts';
import { assertDevEnv, assertProductionEnv } from '#lib/server/env-check.ts';
import { redactError } from '#lib/server/redact.ts';
import { TZ_COOKIE } from '#lib/date.ts';
import { todayForRequest } from '#lib/server/timezone.ts';
import { de } from '#lib/i18n/de.ts';

export const init: ServerInit = async () => {
	if (building) return;
	const env = { DATABASE_URL, BETTER_AUTH_SECRET, ORIGIN };
	if (dev) assertDevEnv(env);
	else assertProductionEnv(env);
	// Applies pending migrations under an advisory lock; fails fast if Postgres is unreachable.
	await migrateAppDb();
	// adapter-node emits this once the HTTP server has closed; idle pool connections would otherwise
	// keep the process alive until Docker kills it.
	process.once('sveltekit:shutdown', () => void closeAppDb());
};

const handleNosniff: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	response.headers.set('X-Content-Type-Options', 'nosniff');
	return response;
};

// The client owns "today": it writes a tz cookie; APP_TIMEZONE only covers the first request.
const handleToday: Handle = ({ event, resolve }) => {
	event.locals.today = todayForRequest(event.cookies.get(TZ_COOKIE), APP_TIMEZONE);
	return resolve(event);
};

const handleAuth = createAuthHandle(getAuth);
const handleAuthUnlessBuilding: Handle = (input) =>
	building ? input.resolve(input.event) : handleAuth(input);

export const handle: Handle = sequence(handleNosniff, handleToday, handleAuthUnlessBuilding);

// Logs server errors only, so 404s do not fill the log, and only what is needed to debug:
// never request bodies, form data, cookies or passwords.
export const handleError: HandleServerError = ({ kind, error, event }) => {
	const known = kind !== 'unknown' ? error : undefined;
	const status = known?.status ?? 500;
	if (status >= 500) {
		console.error('[error]', {
			status,
			route: event.route.id,
			...(error instanceof Error ? redactError(error) : { message: known?.message })
		});
	}
	return { status, message: status === 404 ? de.errors.notFound : de.errors.generic };
};
