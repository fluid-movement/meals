import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import type { Auth } from './auth';
import { loginUrl } from './return-to';
import { routeAccess } from './route-guard';

/**
 * The auth part of the server hook: 404 for /api/auth, session lookup, redirect guard.
 * It imports no SvelteKit virtual modules, so tests run it against a real auth instance.
 */
export function createAuthHandle(getAuth: () => Auth): Handle {
	return async ({ event, resolve }) => {
		const access = routeAccess(event.url.pathname);

		// No request reaches Better Auth's own endpoints.
		if (access === 'blocked') return new Response('Not Found', { status: 404 });

		// /healthz and static assets need no DB round trip.
		if (
			access === 'public' &&
			event.url.pathname !== '/login' &&
			event.url.pathname !== '/logout'
		) {
			return resolve(event);
		}

		const session = await getAuth().api.getSession({ headers: event.request.headers });
		if (session) {
			event.locals.session = session.session;
			event.locals.user = session.user;
		}

		if (access === 'protected' && !session) redirect(303, loginUrl(event.url));

		return resolve(event);
	};
}
