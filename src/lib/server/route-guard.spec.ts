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

	it.each([
		'/',
		'/meals',
		'/plan',
		'/login/extra',
		'/healthz/x',
		'/api/authors',
		'/api/meals',
		'/icons'
	])('protects %s', (path) => {
		expect(routeAccess(path)).toBe('protected');
	});

	it.each([
		'/api/auth',
		'/api/auth/',
		'/api/auth/sign-in/username',
		'/api/auth/get-session',
		'/api/auth/unknown'
	])('blocks %s', (path) => {
		expect(routeAccess(path)).toBe('blocked');
	});
});
