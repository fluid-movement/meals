import { describe, expect, it } from 'vitest';
import {
	collapsedDay,
	MAX_PLAN_DAYS,
	planDates,
	planDaysUntil,
	resolvePlanDays,
	weekBreak,
	type PlanSlot
} from './plan-view';

describe('plan days', () => {
	it('shows whole weeks of days: seven by default, twelve weeks at most', () => {
		expect([null, '', 'x', '-7', '0', '7'].map(resolvePlanDays)).toEqual([7, 7, 7, 7, 7, 7]);
		expect(['8', '14', '9999'].map(resolvePlanDays)).toEqual([14, 14, MAX_PLAN_DAYS]);
	});

	it('finds the days needed to include a date; a past date needs no more', () => {
		const until = (date: string) => planDaysUntil(date, '2026-12-26');
		expect(until('2026-12-20')).toBe(7);
		expect(until('2027-01-01')).toBe(7);
		expect(until('2027-01-02')).toBe(14);
	});

	it('starts today, also when the page was loaded on an earlier day', () => {
		const dates = planDates('2026-12-26', 7, '2026-12-26');
		expect([dates[0], dates.at(-1), dates.length]).toEqual(['2026-12-26', '2027-01-01', 7]);
		expect(planDates('2026-12-26', 7, '2026-12-31')).toEqual(['2026-12-31', '2027-01-01']);
		expect(planDates('2026-12-26', 7, '2027-02-01')).toEqual(dates);
	});

	it('marks the Mondays after today', () => {
		expect(weekBreak('2026-12-28', '2026-12-26')).toBe(1);
		expect(weekBreak('2027-01-04', '2026-12-26')).toBe(2);
		expect(weekBreak('2026-12-27', '2026-12-26')).toBeNull();
		// Today is a Monday, or a Sunday.
		expect(weekBreak('2026-12-28', '2026-12-28')).toBeNull();
		expect(weekBreak('2027-01-04', '2026-12-28')).toBe(1);
		expect(weekBreak('2026-12-28', '2026-12-27')).toBe(1);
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
