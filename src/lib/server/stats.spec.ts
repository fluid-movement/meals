import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { household, meal, plannedItem } from './db/schema';
import { archiveMeal, createMeal, toggleLike } from './meals';
import { loadStats } from './stats';
import { createCategory, createTag, setCategory, setMealTags } from './tags';
import { createTestDb, type TestDb } from './test/db';

let t: TestDb;
let home: string;
let other: string;

const TODAY = '2026-12-21';

function plan(householdId: string, mealId: string, date: string) {
	t.db
		.insert(plannedItem)
		.values({ household_id: householdId, meal_id: mealId, date, slot: 'dinner' })
		.run();
}

beforeEach(() => {
	t = createTestDb();
	[{ id: home }, { id: other }] = t.db
		.insert(household)
		.values([{ name: 'Home' }, { name: 'Other' }])
		.returning({ id: household.id })
		.all();
});
afterEach(() => t.cleanup());

describe('loadStats', () => {
	it('returns empty results for an empty household', () => {
		const stats = loadStats(t.db, home, TODAY);
		expect(stats).toMatchObject({
			eatenTotal: 0,
			mostEatenAllTime: [],
			mostEaten30: [],
			tagBreakdown90: [],
			forgotten: [],
			rediscover: [],
			library: { active: 0, neverEaten: 0, liked: 0 },
			variety30: { total: 0, score: null },
			variety90: { total: 0, score: null }
		});
	});

	it('derives stats from meals and the plan, counting archived meals in past stats only', () => {
		const pasta = createMeal(t.db, home, { name: 'Pasta', urls: [] });
		const curry = createMeal(t.db, home, { name: 'Curry', urls: [] });
		const stew = createMeal(t.db, home, { name: 'Eintopf', urls: [] });
		createMeal(t.db, home, { name: 'Salat', urls: [] });
		toggleLike(t.db, home, curry);
		toggleLike(t.db, home, stew);
		archiveMeal(t.db, home, stew, new Date('2026-12-01T00:00:00Z'));
		plan(home, pasta, '2026-12-20');
		plan(home, pasta, '2026-12-10');
		plan(home, curry, '2026-01-05');
		plan(home, stew, '2026-12-15');
		plan(home, pasta, '2026-12-30'); // future: not eaten

		const kitchen = createCategory(t.db, home, 'Küche')!;
		const italian = createTag(t.db, home, 'Italienisch')!;
		setCategory(t.db, home, italian.id, kitchen.id);
		setMealTags(t.db, home, pasta, [italian.id]);

		const stats = loadStats(t.db, home, TODAY);
		expect(stats.eatenTotal).toBe(4);
		expect(stats.mostEatenAllTime.map((m) => [m.name, m.count])[0]).toEqual(['Pasta', 2]);
		expect(stats.mostEatenAllTime.map((m) => m.name)).toContain('Eintopf');
		expect(stats.mostEaten30.map((m) => m.name)).toEqual(['Pasta', 'Eintopf']);
		expect(stats.tagBreakdown90).toEqual([
			{
				categoryId: kitchen.id,
				categoryName: 'Küche',
				total: 2,
				tags: [{ tagId: italian.id, name: 'Italienisch', count: 2 }]
			}
		]);
		expect(stats.variety30).toEqual({ distinct: 2, total: 3, score: 2 / 3 });
		expect(stats.forgotten.map((m) => m.name)).toEqual(['Curry']);
		expect(stats.library).toEqual({ active: 3, neverEaten: 1, liked: 1 });
	});

	it('never leaks another household', () => {
		const mine = createMeal(t.db, home, { name: 'Mine', urls: [] });
		const theirs = createMeal(t.db, other, { name: 'Theirs', urls: [] });
		toggleLike(t.db, other, theirs);
		plan(home, mine, '2026-12-20');
		plan(other, theirs, '2026-12-20');
		plan(other, theirs, '2026-12-19');
		const tag = createTag(t.db, other, 'Fremd')!;
		setMealTags(t.db, other, theirs, [tag.id]);

		const stats = loadStats(t.db, home, TODAY);
		expect(stats.eatenTotal).toBe(1);
		expect(stats.mostEatenAllTime.map((m) => m.name)).toEqual(['Mine']);
		expect(stats.tagBreakdown90).toEqual([]);
		expect(stats.forgotten).toEqual([]);
		expect(stats.library).toEqual({ active: 1, neverEaten: 0, liked: 0 });
		expect(t.db.select().from(meal).all()).toHaveLength(2);
	});
});
