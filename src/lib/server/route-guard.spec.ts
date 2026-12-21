import { describe, expect, it } from 'vitest';
import { routeAccess } from './route-guard';

describe('routeAccess', () => {
	it.each([
		'/login',
		'/logout',
		'/healthz',
		'/manifest.webmanifest',
		'/service-worker.js',
		'/icons/icon-192.png',
		'/favicon.svg',
		'/robots.txt',
		'/_app/immutable/entry/start.js'
	])('lets %s through without a session', (path) => {
		expect(routeAccess(path)).toBe('public');
	});

	it.each(['/', '/meals', '/plan', '/login/extra', '/healthz/x', '/api/meals', '/icons'])(
		'protects %s',
		(path) => {
			expect(routeAccess(path)).toBe('protected');
		}
	);

	it.each(['/api/auth/sign-in/username', '/api/auth/sign-out', '/api/auth/get-session'])(
		'hands allowlisted %s to Better Auth',
		(path) => {
			expect(routeAccess(path)).toBe('auth-api');
		}
	);

	it.each([
		'/api/auth',
		'/api/auth/',
		'/api/auth/sign-up/email',
		'/api/auth/update-user',
		'/api/auth/sign-in/email',
		'/api/auth/sign-in/username/',
		'/api/auth/is-username-available',
		'/api/auth/sign-in/social',
		'/api/auth/list-sessions',
		'/api/auth/ok'
	])('blocks %s', (path) => {
		expect(routeAccess(path)).toBe('blocked');
	});
});
