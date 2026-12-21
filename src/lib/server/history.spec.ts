import { beforeEach, describe, expect, it } from 'vitest';
import { household, meal, plannedItem, type Slot } from './db/schema';
import { lastEaten, mealHistory, timesEaten } from './history';
import { createMeal, setLiked, toggleLike } from './meals';
import { useTestDb } from './test/db';

const t = useTestDb();
let home: string;
let other: string;
let pasta: string;

const TODAY = '2026-12-21';

async function plan(
	householdId: string,
	mealId: string,
	date: string,
	slot: Slot = 'dinner',
	note?: string
) {
	await t.db
		.insert(plannedItem)
		.values({ household_id: householdId, meal_id: mealId, date, slot, note: note ?? null });
}

beforeEach(async () => {
	[{ id: home }, { id: other }] = await t.db
		.insert(household)
		.values([{ name: 'Home' }, { name: 'Other' }])
		.returning({ id: household.id });
	pasta = await createMeal(t.db, home, { name: 'Pasta', urls: [] });
});

describe('history helpers', () => {
	it('counts today as eaten but not tomorrow', async () => {
		await plan(home, pasta, '2026-12-22');
		expect((await lastEaten(t.db, home, [pasta], TODAY)).size).toBe(0);
		expect((await timesEaten(t.db, home, [pasta], TODAY)).size).toBe(0);
		expect(await mealHistory(t.db, home, pasta, TODAY)).toEqual([]);

		await plan(home, pasta, TODAY);
		expect((await lastEaten(t.db, home, [pasta], TODAY)).get(pasta)).toBe(TODAY);
		expect((await timesEaten(t.db, home, [pasta], TODAY)).get(pasta)).toBe(1);
		expect(await mealHistory(t.db, home, pasta, TODAY)).toHaveLength(1);
	});

	it('derives last eaten, times eaten (with since) and newest-first history with notes', async () => {
		await plan(home, pasta, '2026-12-01', 'lunch', 'lecker');
		await plan(home, pasta, '2026-12-10', 'dinner');
		await plan(home, pasta, '2026-12-10', 'lunch');
		expect((await lastEaten(t.db, home, [pasta], TODAY)).get(pasta)).toBe('2026-12-10');
		expect((await timesEaten(t.db, home, [pasta], TODAY)).get(pasta)).toBe(3);
		expect((await timesEaten(t.db, home, [pasta], TODAY, '2026-12-05')).get(pasta)).toBe(2);
		const history = await mealHistory(t.db, home, pasta, TODAY);
		expect(history.map((h) => [h.date, h.slot, h.note])).toEqual([
			['2026-12-10', 'dinner', null],
			['2026-12-10', 'lunch', null],
			['2026-12-01', 'lunch', 'lecker']
		]);
	});

	it('is scoped to the household', async () => {
		await plan(home, pasta, '2026-12-01');
		expect((await lastEaten(t.db, other, [pasta], TODAY)).size).toBe(0);
		expect((await timesEaten(t.db, other, [pasta], TODAY)).size).toBe(0);
		expect(await mealHistory(t.db, other, pasta, TODAY)).toEqual([]);
	});

	it('still reports history for archived meals', async () => {
		await plan(home, pasta, '2026-12-01');
		await t.db.update(meal).set({ archived_at: new Date() });
		expect(await mealHistory(t.db, home, pasta, TODAY)).toHaveLength(1);
	});
});

describe('toggleLike', () => {
	it('flips the shared heart', async () => {
		expect(await toggleLike(t.db, home, pasta)).toBe(true);
		expect(await toggleLike(t.db, home, pasta)).toBe(false);
	});

	it('rejects a meal of another household and leaves it untouched', async () => {
		expect(await toggleLike(t.db, other, pasta)).toBeUndefined();
		expect((await t.db.select().from(meal))[0]?.liked).toBe(false);
	});
});

describe('setLiked', () => {
	it('is idempotent', async () => {
		expect(await setLiked(t.db, home, pasta, true)).toBe(true);
		expect(await setLiked(t.db, home, pasta, true)).toBe(true);
		expect((await t.db.select().from(meal))[0]?.liked).toBe(true);
		expect(await setLiked(t.db, home, pasta, false)).toBe(false);
		expect(await setLiked(t.db, home, pasta, false)).toBe(false);
		expect((await t.db.select().from(meal))[0]?.liked).toBe(false);
	});

	it('rejects a meal of another household and leaves it untouched', async () => {
		expect(await setLiked(t.db, other, pasta, true)).toBeUndefined();
		expect((await t.db.select().from(meal))[0]?.liked).toBe(false);
	});
});
