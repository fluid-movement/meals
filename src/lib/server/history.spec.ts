import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { household, meal, plannedItem, type Slot } from './db/schema';
import { lastEaten, mealHistory, timesEaten } from './history';
import { createMeal, toggleLike } from './meals';
import { createTestDb, type TestDb } from './test/db';

let t: TestDb;
let home: string;
let other: string;
let pasta: string;

const TODAY = '2026-12-21';

function plan(
	householdId: string,
	mealId: string,
	date: string,
	slot: Slot = 'dinner',
	note?: string
) {
	t.db
		.insert(plannedItem)
		.values({ household_id: householdId, meal_id: mealId, date, slot, note: note ?? null })
		.run();
}

beforeEach(() => {
	t = createTestDb();
	[{ id: home }, { id: other }] = t.db
		.insert(household)
		.values([{ name: 'Home' }, { name: 'Other' }])
		.returning({ id: household.id })
		.all();
	pasta = createMeal(t.db, home, { name: 'Pasta', urls: [] });
});
afterEach(() => t.cleanup());

describe('history helpers', () => {
	it('counts today as eaten but not tomorrow', () => {
		plan(home, pasta, '2026-12-22');
		expect(lastEaten(t.db, home, [pasta], TODAY).size).toBe(0);
		expect(timesEaten(t.db, home, [pasta], TODAY).size).toBe(0);
		expect(mealHistory(t.db, home, pasta, TODAY)).toEqual([]);

		plan(home, pasta, TODAY);
		expect(lastEaten(t.db, home, [pasta], TODAY).get(pasta)).toBe(TODAY);
		expect(timesEaten(t.db, home, [pasta], TODAY).get(pasta)).toBe(1);
		expect(mealHistory(t.db, home, pasta, TODAY)).toHaveLength(1);
	});

	it('derives last eaten, times eaten (with since) and newest-first history with notes', () => {
		plan(home, pasta, '2026-12-01', 'lunch', 'lecker');
		plan(home, pasta, '2026-12-10', 'dinner');
		plan(home, pasta, '2026-12-10', 'lunch');
		expect(lastEaten(t.db, home, [pasta], TODAY).get(pasta)).toBe('2026-12-10');
		expect(timesEaten(t.db, home, [pasta], TODAY).get(pasta)).toBe(3);
		expect(timesEaten(t.db, home, [pasta], TODAY, '2026-12-05').get(pasta)).toBe(2);
		const history = mealHistory(t.db, home, pasta, TODAY);
		expect(history.map((h) => [h.date, h.slot, h.note])).toEqual([
			['2026-12-10', 'dinner', null],
			['2026-12-10', 'lunch', null],
			['2026-12-01', 'lunch', 'lecker']
		]);
	});

	it('is scoped to the household', () => {
		plan(home, pasta, '2026-12-01');
		expect(lastEaten(t.db, other, [pasta], TODAY).size).toBe(0);
		expect(timesEaten(t.db, other, [pasta], TODAY).size).toBe(0);
		expect(mealHistory(t.db, other, pasta, TODAY)).toEqual([]);
	});

	it('still reports history for archived meals', () => {
		plan(home, pasta, '2026-12-01');
		t.db.update(meal).set({ archived_at: new Date() }).run();
		expect(mealHistory(t.db, home, pasta, TODAY)).toHaveLength(1);
	});
});

describe('toggleLike', () => {
	it('flips the shared heart', () => {
		expect(toggleLike(t.db, home, pasta)).toBe(true);
		expect(toggleLike(t.db, home, pasta)).toBe(false);
	});

	it('rejects a meal of another household and leaves it untouched', () => {
		expect(toggleLike(t.db, other, pasta)).toBeUndefined();
		expect(t.db.select().from(meal).get()?.liked).toBe(false);
	});
});
