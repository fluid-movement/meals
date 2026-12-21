import type { Cookies } from '@sveltejs/kit';
import { parseSetCookieHeader, toCookieOptions } from 'better-auth/cookies';
import type { Auth } from './auth';
import { AUTH_BASE_PATH } from './route-guard';

/** Headers carried over from the browser's request; x-real-ip keys the rate limiter. */
const FORWARDED_HEADERS = ['x-real-ip', 'user-agent'];

/**
 * Signs in through Better Auth's HTTP handler, never `auth.api.signInUsername`, so the
 * rate limiter and the disabled-path checks apply exactly as for a direct API call.
 */
export function signInViaHandler(
	auth: Auth,
	incoming: Request,
	credentials: { username: string; password: string }
): Promise<Response> {
	const url = new URL(incoming.url);
	const headers = new Headers({ 'content-type': 'application/json', origin: url.origin });
	for (const name of FORWARDED_HEADERS) {
		const value = incoming.headers.get(name);
		if (value) headers.set(name, value);
	}
	return auth.handler(
		new Request(new URL(`${AUTH_BASE_PATH}/sign-in/username`, url), {
			method: 'POST',
			headers,
			body: JSON.stringify(credentials)
		})
	);
}

/** Copies the Set-Cookie headers of a Better Auth response onto the SvelteKit response. */
export function copyAuthCookies(response: Response, cookies: Cookies): void {
	const header = response.headers.get('set-cookie');
	if (!header) return;
	for (const [name, attributes] of parseSetCookieHeader(header)) {
		cookies.set(name, attributes.value, {
			...toCookieOptions(attributes),
			path: attributes.path || '/'
		});
	}
}
