import { describe, expect, it } from 'vitest';
import { loginUrl, safeReturnTo } from './return-to';

describe('safeReturnTo', () => {
	it.each(['/', '/meals', '/meals/abc?tab=notes', '/plan#today'])('accepts %s', (path) => {
		expect(safeReturnTo(path)).toBe(path);
	});

	it.each([
		'//evil.com',
		'/\\evil.com',
		'\\\\evil.com',
		'https://evil.com',
		'http://localhost/meals',
		'javascript:alert(1)',
		'evil.com',
		'meals',
		'/\t/evil.com',
		'/meals\\..\\..',
		'',
		null,
		undefined
	])('falls back to / for %j', (value) => {
		expect(safeReturnTo(value)).toBe('/');
	});
});

describe('loginUrl', () => {
	it('carries path and query, and round-trips through safeReturnTo', () => {
		const url = new URL('http://localhost/meals/abc?tab=notes&x=1');
		const login = new URL(loginUrl(url), url);
		expect(login.pathname).toBe('/login');
		expect(safeReturnTo(login.searchParams.get('redirectTo'))).toBe('/meals/abc?tab=notes&x=1');
	});

	it('omits the parameter for the home page', () => {
		expect(loginUrl(new URL('http://localhost/'))).toBe('/login');
	});
});
