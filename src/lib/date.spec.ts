import { describe, expect, it } from 'vitest';
import {
	addDays,
	daysBetween,
	isIsoDate,
	isValidTimeZone,
	relativeLabel,
	today,
	weekStart
} from './date';

describe('today', () => {
	const instant = new Date('2026-03-01T23:30:00Z');
	it('uses the calendar date of the given zone', () => {
		expect(today('UTC', instant)).toBe('2026-03-01');
		expect(today('Europe/Berlin', instant)).toBe('2026-03-02');
		expect(today('America/Los_Angeles', instant)).toBe('2026-03-01');
	});
});

describe('isValidTimeZone', () => {
	it('accepts real zones and rejects junk', () => {
		expect(isValidTimeZone('Europe/Berlin')).toBe(true);
		expect(isValidTimeZone('UTC')).toBe(true);
		expect(isValidTimeZone('Mars/Olympus')).toBe(false);
		expect(isValidTimeZone('')).toBe(false);
		expect(isValidTimeZone(undefined)).toBe(false);
		expect(isValidTimeZone('../../etc/passwd')).toBe(false);
	});
});

describe('date arithmetic', () => {
	it('adds days across month, year and leap boundaries', () => {
		expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
		expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
		expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
	});
	it('finds the Monday of the week', () => {
		expect(weekStart('2026-12-21')).toBe('2026-12-21'); // Monday
		expect(weekStart('2026-12-27')).toBe('2026-12-21'); // Sunday
		expect(weekStart('2026-12-23')).toBe('2026-12-21');
		expect(weekStart('2027-01-01')).toBe('2026-12-28');
	});
	it('counts days between dates', () => {
		expect(daysBetween('2026-12-21', '2026-12-25')).toBe(4);
		expect(daysBetween('2026-12-25', '2026-12-21')).toBe(-4);
		expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2); // DST-safe
	});
	it('validates ISO dates', () => {
		expect(isIsoDate('2026-02-28')).toBe(true);
		expect(isIsoDate('2026-02-30')).toBe(false);
		expect(isIsoDate('26-1-1')).toBe(false);
	});
});

describe('relativeLabel', () => {
	const t = '2026-12-21'; // Monday
	it.each([
		['2026-12-21', 'heute'],
		['2026-12-22', 'morgen'],
		['2026-12-23', 'übermorgen'],
		['2026-12-20', 'gestern'],
		['2026-12-19', 'vorgestern'],
		['2026-12-25', 'Freitag'],
		['2026-12-16', 'vor 5 Tagen'],
		['2026-12-31', 'in 10 Tagen'],
		['2026-12-07', 'vor 2 Wochen'],
		['2026-10-21', 'vor 2 Monaten']
	])('%s -> %s', (date, label) => {
		expect(relativeLabel(date, t)).toBe(label);
	});
});

describe('relativeLabel for "zuletzt" badges', () => {
	it('reads "vor N Wochen" for dates weeks back', () => {
		expect(relativeLabel('2026-11-30', '2026-12-21')).toBe('vor 3 Wochen');
	});
});
