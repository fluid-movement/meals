import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { emptyFilters } from '#lib/search-filters.ts';
import { household, plannedItem, requestedMeal } from './db/schema';
import { archiveMeal, createMeal, toggleLike } from './meals';
import { requestMeal } from './requests';
import { loadSuggestions } from './suggest';
import { createTestDb, type TestDb } from './test/db';

let t: TestDb;
let home: string;
let other: string;

const TODAY = '2026-12-21';

const add = (householdId: string, name: string, extra: { effort?: number } = {}) =>
	createMeal(t.db, householdId, { name, urls: [], ...extra });

function plan(householdId: string, mealId: string, date: string) {
	t.db
		.insert(plannedItem)
		.values({ household_id: householdId, meal_id: mealId, date, slot: 'dinner' })
		.run();
}

const ids = (list: { id: string }[]) => list.map((m) => m.id);

beforeEach(() => {
	t = createTestDb();
	[{ id: home }, { id: other }] = t.db
		.insert(household)
		.values([{ name: 'Home' }, { name: 'Other' }])
		.returning({ id: household.id })
		.all();
});
afterEach(() => t.cleanup());

describe('loadSuggestions', () => {
	it('orders scored meals by staleness with never-eaten first', () => {
		const old = add(home, 'Old');
		const mid = add(home, 'Mid');
		const never = add(home, 'Never');
		plan(home, old, '2026-09-01');
		plan(home, mid, '2026-11-15');
		const out = loadSuggestions(t.db, home, TODAY);
		expect(ids(out.scored)).toEqual([never, old, mid]);
		expect(out.requested).toEqual([]);
	});

	it('lists open requests first, oldest first, and does not score them', () => {
		const a = add(home, 'A');
		const b = add(home, 'B');
		const c = add(home, 'C');
		requestMeal(t.db, home, b, null);
		requestMeal(t.db, home, a, null);
		t.db
			.update(requestedMeal)
			.set({ requested_at: new Date('2026-12-01T10:00:00Z') })
			.where(eq(requestedMeal.meal_id, a))
			.run();
		const out = loadSuggestions(t.db, home, TODAY);
		expect(ids(out.requested)).toEqual([a, b]);
		expect(ids(out.scored)).toEqual([c]);
	});

	it('excludes archived meals and meals planned today through today+7', () => {
		const archived = add(home, 'Archived');
		const soon = add(home, 'Soon');
		const edge = add(home, 'Edge');
		const later = add(home, 'Later');
		const requestedSoon = add(home, 'Requested soon');
		archiveMeal(t.db, home, archived, new Date('2026-12-01T00:00:00Z'));
		plan(home, soon, TODAY);
		plan(home, edge, '2026-12-28');
		plan(home, later, '2026-12-29');
		plan(home, requestedSoon, '2026-12-23');
		requestMeal(t.db, home, requestedSoon, null);
		const out = loadSuggestions(t.db, home, TODAY);
		expect(ids(out.scored)).toEqual([later]);
		expect(out.requested).toEqual([]);
	});

	it('skips meals eaten in the last 14 days', () => {
		const recent = add(home, 'Recent');
		const fine = add(home, 'Fine');
		plan(home, recent, '2026-12-15');
		plan(home, fine, '2026-12-01');
		expect(ids(loadSuggestions(t.db, home, TODAY).scored)).toEqual([fine]);
	});

	it('honours filters and shows what exists for a tiny library', () => {
		const easy = add(home, 'Easy', { effort: 1 });
		add(home, 'Hard', { effort: 3 });
		toggleLike(t.db, home, easy);
		const out = loadSuggestions(t.db, home, TODAY, { ...emptyFilters, effort: 1 });
		expect(ids(out.scored)).toEqual([easy]);
		expect(out.scored[0].liked).toBe(true);
		expect(loadSuggestions(t.db, home, TODAY, { ...emptyFilters, q: 'zzz' })).toEqual({
			requested: [],
			scored: []
		});
	});

	it('is scoped to the household', () => {
		add(other, 'Foreign');
		const mine = add(home, 'Mine');
		const out = loadSuggestions(t.db, home, TODAY);
		expect(ids(out.scored)).toEqual([mine]);
	});
});
