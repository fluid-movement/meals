// The page lists of the freshness contract (README, "Service worker and freshness").
import { expect, it } from 'vitest';
import { opensOffline, refreshesOnFocus } from './pages.ts';

it.each([
	// address, opens offline, refreshed on focus
	['/plan', true, true],
	['/plan?week=2026-12-21', true, true],
	['/meals', true, true],
	['/meals?q=lin', false, true],
	['/meals/abc123', true, true],
	['/requests', true, true],
	['/plan/2026-12-21', false, true],
	['/search', false, false],
	['/tags', false, true],
	['/sources', false, true],
	['/sources/books/abc123', true, true],
	['/sources/websites/abc123', true, true],
	['/sources/books/abc123/__data.json', false, false],
	['/stats', false, true],
	['/meals/new', false, false],
	['/meals/abc123/edit', false, false],
	['/settings/data', false, false],
	['/login', false, false],
	['/surprise', false, false],
	['/meals/__data.json', false, false]
])('%s: opens offline %s, refreshed on focus %s', (address, offline, focus) => {
	const url = new URL(address, 'https://meal.example');
	expect(opensOffline(url)).toBe(offline);
	expect(refreshesOnFocus(url)).toBe(focus);
});
