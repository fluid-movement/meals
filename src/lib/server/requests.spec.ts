import { beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { mealSchema } from '#lib/meal-schema.ts';
import { household, plannedItem, requestedMeal, user } from './db/schema';
import { archiveMeal, createMeal } from './meals';
import { createPlannedItem, deletePlannedItem } from './plan';
import {
	assignRequest,
	listRequests,
	removeRequest,
	requestMeal,
	restoreRequest
} from './requests';
import { useTestDb } from './test/db';
import { placeholderAddress } from './username';

const t = useTestDb();
let home: string;
let other: string;
let anna: string;
let ben: string;

const TODAY = '2026-12-21';

async function addHousehold(name: string): Promise<string> {
	const [row] = await t.db.insert(household).values({ name }).returning();
	return row.id;
}

async function addUser(householdId: string, name: string): Promise<string> {
	const id = crypto.randomUUID();
	await t.db
		.insert(user)
		.values({ id, name, username: id, email: placeholderAddress(id), household_id: householdId });
	return id;
}

const addMeal = (householdId: string, name: string) =>
	createMeal(t.db, householdId, mealSchema.parse({ name }));

const openRequests = () => t.db.select().from(requestedMeal);

beforeEach(async () => {
	home = await addHousehold('home');
	other = await addHousehold('other');
	anna = await addUser(home, 'Anna');
	ben = await addUser(home, 'Ben');
});

describe('requestMeal', () => {
	it('keeps the first request when the meal is requested again by either person', async () => {
		const pasta = await addMeal(home, 'Pasta');
		expect(await requestMeal(t.db, home, pasta, anna, 'extra Käse')).toBe('created');
		expect(await requestMeal(t.db, home, pasta, ben, 'andere Notiz')).toBe('exists');
		expect(await requestMeal(t.db, home, pasta, anna, 'noch eine')).toBe('exists');
		const rows = await openRequests();
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({ requested_by: anna, note: 'extra Käse' });
	});

	it('rejects archived meals and meals of another household', async () => {
		const archived = await addMeal(home, 'Alt');
		await archiveMeal(t.db, home, archived, new Date());
		const foreign = await addMeal(other, 'Fremd');
		expect(await requestMeal(t.db, home, archived, anna)).toBe('invalid_meal');
		expect(await requestMeal(t.db, home, foreign, anna)).toBe('invalid_meal');
		expect(await requestMeal(t.db, home, 'nope', anna)).toBe('invalid_meal');
		expect(await openRequests()).toHaveLength(0);
	});
});

describe('listRequests', () => {
	it('shows requester, note and the earliest planned date from today onward', async () => {
		const pasta = await addMeal(home, 'Pasta');
		const soup = await addMeal(home, 'Suppe');
		await requestMeal(t.db, home, pasta, anna, 'bitte');
		await requestMeal(t.db, home, soup, ben);
		await createPlannedItem(t.db, home, { date: '2026-12-20', slot: 'dinner', meal_id: pasta });
		await createPlannedItem(t.db, home, { date: '2026-12-25', slot: 'dinner', meal_id: pasta });
		await createPlannedItem(t.db, home, { date: '2026-12-23', slot: 'lunch', meal_id: pasta });
		const list = await listRequests(t.db, home, TODAY);
		const byName = Object.fromEntries(list.map((r) => [r.meal.name, r]));
		expect(byName.Pasta).toMatchObject({
			requested_by_name: 'Anna',
			note: 'bitte',
			planned_date: '2026-12-23'
		});
		expect(byName.Suppe.planned_date).toBeNull();
	});

	it('ignores past plans and is scoped to the household', async () => {
		const pasta = await addMeal(home, 'Pasta');
		await requestMeal(t.db, home, pasta, anna);
		await createPlannedItem(t.db, home, { date: '2026-12-20', slot: 'dinner', meal_id: pasta });
		expect((await listRequests(t.db, home, TODAY))[0].planned_date).toBeNull();
		expect(await listRequests(t.db, other, TODAY)).toEqual([]);
	});
});

describe('removeRequest', () => {
	it('removes only requests of the own household', async () => {
		const pasta = await addMeal(home, 'Pasta');
		await requestMeal(t.db, home, pasta, anna);
		const id = (await openRequests())[0].id;
		expect(await removeRequest(t.db, other, id)).toBeNull();
		expect(await openRequests()).toHaveLength(1);
		expect(await removeRequest(t.db, home, id)).toMatchObject({ meal_id: pasta });
		expect(await openRequests()).toHaveLength(0);
	});
});

describe('restoreRequest', () => {
	async function removed() {
		const pasta = await addMeal(home, 'Pasta');
		await requestMeal(t.db, home, pasta, ben, 'mit Käse');
		const [before] = await openRequests();
		return { pasta, before, gone: (await removeRequest(t.db, home, before.id))! };
	}

	it('brings the wish back with its meal, time, requester and note', async () => {
		const { before, gone } = await removed();
		expect(await restoreRequest(t.db, home, gone)).toBe('created');
		const [after] = await openRequests();
		expect(after).toEqual({ ...before, id: after.id });
	});

	it('cannot restore into another household, and keeps a newer wish', async () => {
		const { pasta, gone } = await removed();
		expect(await restoreRequest(t.db, other, gone)).toBe('invalid_meal');
		expect(await openRequests()).toHaveLength(0);
		await requestMeal(t.db, home, pasta, anna);
		expect(await restoreRequest(t.db, home, gone)).toBe('exists');
		expect(await openRequests()).toMatchObject([{ requested_by: anna }]);
	});

	it('drops a requester from another household and refuses archived meals', async () => {
		const { pasta, gone } = await removed();
		const stranger = await addUser(other, 'Fremd');
		expect(await restoreRequest(t.db, home, { ...gone, requested_by: stranger })).toBe('created');
		expect(await openRequests()).toMatchObject([{ requested_by: null }]);
		await archiveMeal(t.db, home, pasta, new Date());
		expect(await restoreRequest(t.db, home, gone)).toBe('invalid_meal');
	});
});

describe('assignRequest', () => {
	it('creates the planned item and deletes the request', async () => {
		const pasta = await addMeal(home, 'Pasta');
		await requestMeal(t.db, home, pasta, anna);
		const id = (await openRequests())[0].id;
		const result = await assignRequest(t.db, home, id, { date: TODAY, slot: 'dinner' }, ben);
		expect(result.ok).toBe(true);
		expect(await openRequests()).toHaveLength(0);
		expect(await t.db.select().from(plannedItem)).toMatchObject([
			{ meal_id: pasta, date: TODAY, slot: 'dinner', cook_user_id: ben }
		]);
	});

	it('is atomic: a failing request delete rolls the planned item back', async () => {
		const pasta = await addMeal(home, 'Pasta');
		await requestMeal(t.db, home, pasta, anna);
		const id = (await openRequests())[0].id;
		await t.db.$client.query(
			`create function fail_request_delete() returns trigger language plpgsql as $$
			 begin raise exception 'boom'; end $$`
		);
		await t.db.$client.query(
			`create trigger fail_delete before delete on requested_meal
			 for each row execute function fail_request_delete()`
		);
		try {
			await expect(
				assignRequest(t.db, home, id, { date: TODAY, slot: 'dinner' })
			).rejects.toThrow();
			expect(await openRequests()).toHaveLength(1);
			expect(await t.db.select().from(plannedItem)).toHaveLength(0);
		} finally {
			await t.db.$client.query('drop trigger fail_delete on requested_meal');
			await t.db.$client.query('drop function fail_request_delete()');
		}
	});

	it('keeps the request when planning fails', async () => {
		const pasta = await addMeal(home, 'Pasta');
		await requestMeal(t.db, home, pasta, anna);
		const id = (await openRequests())[0].id;
		expect(await assignRequest(t.db, home, id, { date: 'kaputt', slot: 'dinner' })).toEqual({
			ok: false,
			reason: 'invalid_target'
		});
		expect(
			await assignRequest(t.db, home, id, { date: TODAY, slot: 'dinner' }, 'stranger')
		).toEqual({
			ok: false,
			reason: 'invalid_cook'
		});
		expect(await openRequests()).toHaveLength(1);
	});

	it('does not restore the request when the planned item is deleted later', async () => {
		const pasta = await addMeal(home, 'Pasta');
		await requestMeal(t.db, home, pasta, anna);
		const result = await assignRequest(t.db, home, (await openRequests())[0].id, {
			date: TODAY,
			slot: 'dinner'
		});
		if (!result.ok) throw new Error(result.reason);
		await deletePlannedItem(t.db, home, result.id);
		expect(await openRequests()).toHaveLength(0);
	});

	it('cannot assign a request of another household', async () => {
		const foreign = await addMeal(other, 'Fremd');
		await requestMeal(t.db, other, foreign, null);
		const [{ id }] = await t.db
			.select()
			.from(requestedMeal)
			.where(eq(requestedMeal.meal_id, foreign));
		expect(await assignRequest(t.db, home, id, { date: TODAY, slot: 'dinner' })).toEqual({
			ok: false,
			reason: 'request_not_found'
		});
		expect(await openRequests()).toHaveLength(1);
		expect(await t.db.select().from(plannedItem)).toHaveLength(0);
	});
});

it('assignRequest and archiveMeal of the same meal never deadlock', async () => {
	for (let round = 0; round < 12; round++) {
		const mealId = await addMeal(home, `Meal ${round}`);
		await requestMeal(t.db, home, mealId, anna);
		const [request] = await t.db
			.select()
			.from(requestedMeal)
			.where(eq(requestedMeal.meal_id, mealId));
		const assign = () =>
			assignRequest(t.db, home, request.id, { date: TODAY, slot: 'dinner' }, null);
		const archive = () => archiveMeal(t.db, home, mealId, new Date());
		// Either order wins; neither may reject.
		await Promise.all(round % 2 === 0 ? [assign(), archive()] : [archive(), assign()]);
		expect(await openRequests()).toHaveLength(0);
	}
});
