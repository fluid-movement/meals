import { getAuth } from '#lib/server/app.ts';
import { logoutResponse } from '#lib/server/logout.ts';
import type { RequestHandler } from './$types';

// Signs out through Better Auth: deletes the session row; the sveltekitCookies plugin clears the
// cookies on this response. Public route, so a stale tab without a session still lands on /login.
export const POST: RequestHandler = async ({ request, locals }) => {
	if (locals.session) await getAuth().api.signOut({ headers: request.headers });
	return logoutResponse();
};
