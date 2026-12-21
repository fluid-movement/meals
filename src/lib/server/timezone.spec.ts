import { describe, expect, it } from 'vitest';
import { resolveTimeZone, todayForRequest } from './timezone';

const now = new Date('2026-03-01T23:30:00Z');

describe('resolveTimeZone', () => {
	it('prefers a valid cookie over the fallback', () => {
		expect(resolveTimeZone('Asia/Tokyo', 'Europe/Berlin')).toBe('Asia/Tokyo');
	});
	it('falls back to APP_TIMEZONE when the cookie is missing', () => {
		expect(resolveTimeZone(undefined, 'Europe/Berlin')).toBe('Europe/Berlin');
	});
	it('ignores an invalid cookie', () => {
		expect(resolveTimeZone('Nope/Nowhere', 'Europe/Berlin')).toBe('Europe/Berlin');
	});
	it('defaults to UTC when nothing valid is given', () => {
		expect(resolveTimeZone('bad', 'also bad')).toBe('UTC');
		expect(resolveTimeZone(undefined, undefined)).toBe('UTC');
	});
});

describe('todayForRequest', () => {
	it('derives the date in the resolved zone', () => {
		expect(todayForRequest('Europe/Berlin', undefined, now)).toBe('2026-03-02');
		expect(todayForRequest('garbage', undefined, now)).toBe('2026-03-01');
	});
});
