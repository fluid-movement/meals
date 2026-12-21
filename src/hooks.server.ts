import type { Handle, HandleServerError, ServerInit } from '@sveltejs/kit/hooks';
import { sequence } from '@sveltejs/kit/hooks';
import { building, dev } from '$app/env';
import { APP_TIMEZONE, BETTER_AUTH_SECRET, DATA_DIR, ORIGIN } from '$app/env/private';
import { getAuth, getDb } from '#lib/server/app.ts';
import { createAuthHandle } from '#lib/server/auth-handle.ts';
import { assertProductionEnv } from '#lib/server/env-check.ts';
import { TZ_COOKIE } from '#lib/date.ts';
import { todayForRequest } from '#lib/server/timezone.ts';
import { de } from '#lib/i18n/de.ts';

export const init: ServerInit = () => {
	if (building) return;
	if (!dev) assertProductionEnv({ BETTER_AUTH_SECRET, ORIGIN, DATA_DIR });
	getDb(); // opens the DB and applies migrations, failing fast on a missing mount
};

// The client owns "today": it writes a tz cookie; APP_TIMEZONE only covers the first request.
const handleToday: Handle = ({ event, resolve }) => {
	event.locals.today = todayForRequest(event.cookies.get(TZ_COOKIE), APP_TIMEZONE);
	return resolve(event);
};

const handleAuth = createAuthHandle(getAuth);
const handleAuthUnlessBuilding: Handle = (input) =>
	building ? input.resolve(input.event) : handleAuth(input);

export const handle: Handle = sequence(handleToday, handleAuthUnlessBuilding);

// Logs only what is needed to debug: never request bodies, form data, cookies or passwords.
export const handleError: HandleServerError = ({ kind, error, event }) => {
	const known = kind !== 'unknown' ? error : undefined;
	const status = known?.status ?? 500;
	console.error('[error]', {
		status,
		route: event.route.id,
		message: error instanceof Error ? error.message : known?.message,
		stack: error instanceof Error ? error.stack : undefined
	});
	return { status, message: status === 404 ? de.errors.notFound : de.errors.generic };
};
