/**
 * Better Auth base path; the factory uses Better Auth's default. Nothing below it is reachable
 * over HTTP: login calls the handler inside the process (sign-in.ts), logout is /logout, and
 * users and the household are managed via the CLI.
 */
export const AUTH_BASE_PATH = '/api/auth';

/** Pages reachable without a session. /logout only ends a session and redirects to /login. */
const PUBLIC_PATHS = new Set(['/login', '/logout', '/healthz']);

/** PWA and static assets (manifest, service worker, icons, build output). */
const PUBLIC_FILES = new Set([
	'/manifest.webmanifest',
	'/manifest.json',
	'/service-worker.js',
	'/robots.txt',
	'/favicon.ico',
	'/favicon.svg',
	'/favicon.png',
	'/apple-touch-icon.png'
]);
const PUBLIC_PREFIXES = ['/_app/', '/icons/'];

export type RouteAccess =
	/** Reachable without a session. */
	| 'public'
	/** /api/auth and everything below it: reject with 404. */
	| 'blocked'
	/** Needs a session; redirect to /login without one. */
	| 'protected';

/** Decides how the auth hook treats a request path. Pure, so it is unit-tested directly. */
export function routeAccess(pathname: string): RouteAccess {
	if (pathname === AUTH_BASE_PATH || pathname.startsWith(`${AUTH_BASE_PATH}/`)) {
		return 'blocked';
	}
	if (PUBLIC_PATHS.has(pathname) || PUBLIC_FILES.has(pathname)) return 'public';
	if (PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return 'public';
	return 'protected';
}
