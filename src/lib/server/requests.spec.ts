import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { mealSchema } from '#lib/meal-schema.ts';
import { household, plannedItem, requestedMeal, user } from './db/schema';
import { archiveMeal, createMeal } from './meals';
import { createPlannedItem, deletePlannedItem } from './plan';
import { assignRequest, listRequests, removeRequest, requestMeal } from './requests';
import { createTestDb, type TestDb } from './test/db';
import { placeholderAddress } from './username';

let t: TestDb;
let home: string;
let other: string;
let anna: string;
let ben: string;

const TODAY = '2026-12-21';

function addHousehold(name: string): string {
	return t.db.insert(household).values({ name }).returning().all()[0].id;
}

function addUser(householdId: string, name: string): string {
	const id = crypto.randomUUID();
	t.db
		.insert(user)
		.values({ id, name, username: id, email: placeholderAddress(id), household_id: householdId })
		.run();
	return id;
}

const addMeal = (householdId: string, name: string) =>
	createMeal(t.db, householdId, mealSchema.parse({ name }));

const openRequests = () => t.db.select().from(requestedMeal).all();

beforeEach(() => {
	t = createTestDb();
	home = addHousehold('home');
	other = addHousehold('other');
	anna = addUser(home, 'Anna');
	ben = addUser(home, 'Ben');
});
afterEach(() => t.cleanup());

describe('requestMeal', () => {
	it('keeps the first request when the meal is requested again by either person', () => {
		const pasta = addMeal(home, 'Pasta');
		expect(requestMeal(t.db, home, pasta, anna, 'extra Käse')).toBe('created');
		expect(requestMeal(t.db, home, pasta, ben, 'andere Notiz')).toBe('exists');
		expect(requestMeal(t.db, home, pasta, anna, 'noch eine')).toBe('exists');
		const rows = openRequests();
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({ requested_by: anna, note: 'extra Käse' });
	});

	it('rejects archived meals and meals of another household', () => {
		const archived = addMeal(home, 'Alt');
		archiveMeal(t.db, home, archived, new Date());
		const foreign = addMeal(other, 'Fremd');
		expect(requestMeal(t.db, home, archived, anna)).toBe('invalid_meal');
		expect(requestMeal(t.db, home, foreign, anna)).toBe('invalid_meal');
		expect(requestMeal(t.db, home, 'nope', anna)).toBe('invalid_meal');
		expect(openRequests()).toHaveLength(0);
	});
});

describe('listRequests', () => {
	it('shows requester, note and the earliest planned date from today onward', () => {
		const pasta = addMeal(home, 'Pasta');
		const soup = addMeal(home, 'Suppe');
		requestMeal(t.db, home, pasta, anna, 'bitte');
		requestMeal(t.db, home, soup, ben);
		createPlannedItem(t.db, home, { date: '2026-12-20', slot: 'dinner', meal_id: pasta });
		createPlannedItem(t.db, home, { date: '2026-12-25', slot: 'dinner', meal_id: pasta });
		createPlannedItem(t.db, home, { date: '2026-12-23', slot: 'lunch', meal_id: pasta });
		const list = listRequests(t.db, home, TODAY);
		const byName = Object.fromEntries(list.map((r) => [r.meal.name, r]));
		expect(byName.Pasta).toMatchObject({
			requested_by_name: 'Anna',
			note: 'bitte',
			planned_date: '2026-12-23'
		});
		expect(byName.Suppe.planned_date).toBeNull();
	});

	it('ignores past plans and is scoped to the household', () => {
		const pasta = addMeal(home, 'Pasta');
		requestMeal(t.db, home, pasta, anna);
		createPlannedItem(t.db, home, { date: '2026-12-20', slot: 'dinner', meal_id: pasta });
		expect(listRequests(t.db, home, TODAY)[0].planned_date).toBeNull();
		expect(listRequests(t.db, other, TODAY)).toEqual([]);
	});
});

describe('removeRequest', () => {
	it('removes only requests of the own household', () => {
		const pasta = addMeal(home, 'Pasta');
		requestMeal(t.db, home, pasta, anna);
		const id = openRequests()[0].id;
		expect(removeRequest(t.db, other, id)).toBe(false);
		expect(openRequests()).toHaveLength(1);
		expect(removeRequest(t.db, home, id)).toBe(true);
		expect(openRequests()).toHaveLength(0);
	});
});

describe('assignRequest', () => {
	it('creates the planned item and deletes the request', () => {
		const pasta = addMeal(home, 'Pasta');
		requestMeal(t.db, home, pasta, anna);
		const id = openRequests()[0].id;
		const result = assignRequest(t.db, home, id, { date: TODAY, slot: 'dinner' }, ben);
		expect(result.ok).toBe(true);
		expect(openRequests()).toHaveLength(0);
		expect(t.db.select().from(plannedItem).all()).toMatchObject([
			{ meal_id: pasta, date: TODAY, slot: 'dinner', cook_user_id: ben }
		]);
	});

	it('is atomic: a failing request delete rolls the planned item back', () => {
		const pasta = addMeal(home, 'Pasta');
		requestMeal(t.db, home, pasta, anna);
		const id = openRequests()[0].id;
		t.db.$client.exec(
			`create trigger fail_delete before delete on requested_meal
			 begin select raise(abort, 'boom'); end`
		);
		expect(() => assignRequest(t.db, home, id, { date: TODAY, slot: 'dinner' })).toThrow();
		expect(openRequests()).toHaveLength(1);
		expect(t.db.select().from(plannedItem).all()).toHaveLength(0);
	});

	it('keeps the request when planning fails', () => {
		const pasta = addMeal(home, 'Pasta');
		requestMeal(t.db, home, pasta, anna);
		const id = openRequests()[0].id;
		expect(assignRequest(t.db, home, id, { date: 'kaputt', slot: 'dinner' })).toEqual({
			ok: false,
			reason: 'invalid_target'
		});
		expect(assignRequest(t.db, home, id, { date: TODAY, slot: 'dinner' }, 'stranger')).toEqual({
			ok: false,
			reason: 'invalid_cook'
		});
		expect(openRequests()).toHaveLength(1);
	});

	it('does not restore the request when the planned item is deleted later', () => {
		const pasta = addMeal(home, 'Pasta');
		requestMeal(t.db, home, pasta, anna);
		const result = assignRequest(t.db, home, openRequests()[0].id, { date: TODAY, slot: 'dinner' });
		if (!result.ok) throw new Error(result.reason);
		deletePlannedItem(t.db, home, result.id);
		expect(openRequests()).toHaveLength(0);
	});

	it('cannot assign a request of another household', () => {
		const foreign = addMeal(other, 'Fremd');
		requestMeal(t.db, other, foreign, null);
		const id = t.db.select().from(requestedMeal).where(eq(requestedMeal.meal_id, foreign)).get()!
			.id;
		expect(assignRequest(t.db, home, id, { date: TODAY, slot: 'dinner' })).toEqual({
			ok: false,
			reason: 'request_not_found'
		});
		expect(openRequests()).toHaveLength(1);
		expect(t.db.select().from(plannedItem).all()).toHaveLength(0);
	});
});
