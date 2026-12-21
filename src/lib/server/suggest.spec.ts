import { beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { emptyFilters } from '#lib/search-filters.ts';
import { household, plannedItem, requestedMeal } from './db/schema';
import { archiveMeal, createMeal, toggleLike } from './meals';
import { requestMeal } from './requests';
import { loadSuggestions } from './suggest';
import { useTestDb } from './test/db';

const t = useTestDb();
let home: string;
let other: string;

const TODAY = '2026-12-21';

const add = (householdId: string, name: string, extra: { effort?: number } = {}) =>
	createMeal(t.db, householdId, { name, urls: [], ...extra });

async function plan(householdId: string, mealId: string, date: string) {
	await t.db
		.insert(plannedItem)
		.values({ household_id: householdId, meal_id: mealId, date, slot: 'dinner' });
}

const ids = (list: { id: string }[]) => list.map((m) => m.id);

beforeEach(async () => {
	[{ id: home }, { id: other }] = await t.db
		.insert(household)
		.values([{ name: 'Home' }, { name: 'Other' }])
		.returning({ id: household.id });
});

describe('loadSuggestions', () => {
	it('orders scored meals by staleness with never-eaten first', async () => {
		const old = await add(home, 'Old');
		const mid = await add(home, 'Mid');
		const never = await add(home, 'Never');
		await plan(home, old, '2026-09-01');
		await plan(home, mid, '2026-11-15');
		const out = await loadSuggestions(t.db, home, TODAY);
		expect(ids(out.scored)).toEqual([never, old, mid]);
		expect(out.requested).toEqual([]);
	});

	it('lists open requests first, oldest first, and does not score them', async () => {
		const a = await add(home, 'A');
		const b = await add(home, 'B');
		const c = await add(home, 'C');
		await requestMeal(t.db, home, b, null);
		await requestMeal(t.db, home, a, null);
		await t.db
			.update(requestedMeal)
			.set({ requested_at: new Date('2026-12-01T10:00:00Z') })
			.where(eq(requestedMeal.meal_id, a));
		const out = await loadSuggestions(t.db, home, TODAY);
		expect(ids(out.requested)).toEqual([a, b]);
		expect(ids(out.scored)).toEqual([c]);
	});

	it('excludes archived meals and meals planned today through today+7', async () => {
		const archived = await add(home, 'Archived');
		const soon = await add(home, 'Soon');
		const edge = await add(home, 'Edge');
		const later = await add(home, 'Later');
		const requestedSoon = await add(home, 'Requested soon');
		await archiveMeal(t.db, home, archived, new Date('2026-12-01T00:00:00Z'));
		await plan(home, soon, TODAY);
		await plan(home, edge, '2026-12-28');
		await plan(home, later, '2026-12-29');
		await plan(home, requestedSoon, '2026-12-23');
		await requestMeal(t.db, home, requestedSoon, null);
		const out = await loadSuggestions(t.db, home, TODAY);
		expect(ids(out.scored)).toEqual([later]);
		expect(out.requested).toEqual([]);
	});

	it('skips meals eaten in the last 14 days', async () => {
		const recent = await add(home, 'Recent');
		const fine = await add(home, 'Fine');
		await plan(home, recent, '2026-12-15');
		await plan(home, fine, '2026-12-01');
		expect(ids((await loadSuggestions(t.db, home, TODAY)).scored)).toEqual([fine]);
	});

	it('honours filters and shows what exists for a tiny library', async () => {
		const easy = await add(home, 'Easy', { effort: 1 });
		await add(home, 'Hard', { effort: 3 });
		await toggleLike(t.db, home, easy);
		const out = await loadSuggestions(t.db, home, TODAY, { ...emptyFilters, effort: 1 });
		expect(ids(out.scored)).toEqual([easy]);
		expect(out.scored[0].liked).toBe(true);
		expect(await loadSuggestions(t.db, home, TODAY, { ...emptyFilters, q: 'zzz' })).toEqual({
			requested: [],
			scored: []
		});
	});

	it('is scoped to the household', async () => {
		await add(other, 'Foreign');
		const mine = await add(home, 'Mine');
		const out = await loadSuggestions(t.db, home, TODAY);
		expect(ids(out.scored)).toEqual([mine]);
	});
});
