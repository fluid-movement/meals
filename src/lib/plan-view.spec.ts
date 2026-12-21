import { describe, expect, it } from 'vitest';
import { collapsedDay, resolveWeek, weekDates, type PlanSlot } from './plan-view';

describe('resolveWeek / weekDates', () => {
	it('maps any date to its Monday and falls back to the week of today', () => {
		expect(resolveWeek('2026-12-24', '2026-01-01')).toBe('2026-12-21');
		expect(resolveWeek(null, '2026-12-27')).toBe('2026-12-21');
		expect(resolveWeek('2026-02-30', '2026-12-21')).toBe('2026-12-21');
		expect(weekDates('2026-12-28')).toEqual([
			'2026-12-28',
			'2026-12-29',
			'2026-12-30',
			'2026-12-31',
			'2027-01-01',
			'2027-01-02',
			'2027-01-03'
		]);
	});
});

describe('collapsedDay', () => {
	const day = (...filled: PlanSlot[]) => new Set(filled);

	it('an empty day offers lunch and dinner; breakfast and snack wait for the toggle', () => {
		expect(collapsedDay(day(), false)).toEqual({
			shown: [],
			addable: ['lunch', 'dinner'],
			canToggle: true
		});
		expect(collapsedDay(day(), true).addable).toEqual(['breakfast', 'lunch', 'dinner', 'snack']);
	});

	it('shows used slots (breakfast too) and offers only the empty ones', () => {
		expect(collapsedDay(day('breakfast', 'dinner'), false)).toEqual({
			shown: ['breakfast', 'dinner'],
			addable: ['lunch'],
			canToggle: true
		});
		expect(collapsedDay(day('breakfast', 'snack', 'lunch'), false)).toEqual({
			shown: ['breakfast', 'lunch', 'snack'],
			addable: ['dinner'],
			canToggle: false
		});
	});
});
