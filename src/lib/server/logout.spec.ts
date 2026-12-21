import { describe, expect, it } from 'vitest';
import { logoutResponse } from './logout';

describe('logoutResponse', () => {
	it('redirects to /login and clears cached site data', () => {
		const response = logoutResponse();
		expect(response.status).toBe(303);
		expect(response.headers.get('location')).toBe('/login');
		expect(response.headers.get('clear-site-data')).toBe('"cache", "storage"');
	});
});
