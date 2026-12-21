import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { sequence } from '@sveltejs/kit/hooks';
import { building, dev } from '$app/env';
import { APP_TIMEZONE, BETTER_AUTH_SECRET, DATA_DIR, ORIGIN } from '$app/env/private';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { getAuth, getDb } from '#lib/server/app.ts';
import { assertProductionEnv } from '#lib/server/env-check.ts';
import { TZ_COOKIE } from '#lib/date.ts';
import { todayForRequest } from '#lib/server/timezone.ts';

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

const handleBetterAuth: Handle = async ({ event, resolve }) => {
	if (building || event.url.pathname === '/healthz') return resolve(event);

	const auth = getAuth();
	const session = await auth.api.getSession({ headers: event.request.headers });

	if (session) {
		event.locals.session = session.session;
		event.locals.user = session.user;
	}

	return svelteKitHandler({ event, resolve, auth, building });
};

export const handle: Handle = sequence(handleToday, handleBetterAuth);
