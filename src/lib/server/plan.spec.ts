import { beforeEach, describe, expect, it } from 'vitest';
import { and, asc, eq } from 'drizzle-orm';
import { mealSchema } from '#lib/meal-schema.ts';
import { household, meal, plannedItem, user, type Slot } from './db/schema';
import { archiveMeal, createMeal, getMeal } from './meals';
import {
	countPlannedAfter,
	createPlannedItem,
	deletePlannedItem,
	duplicatePlannedItem,
	listCooks,
	listPickerMeals,
	listPlan,
	movePlannedItem,
	quickCreateAndPlan,
	reorderPlannedItem,
	restorePlannedItem,
	updatePlannedItem
} from './plan';
import { useTestDb } from './test/db';
import { placeholderAddress } from './username';

const t = useTestDb();
let home: string;
let other: string;

const DAY = '2026-12-21';
const NEXT = '2026-12-22';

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

async function plan(mealId: string, date = DAY, slot: Slot = 'dinner') {
	const result = await createPlannedItem(t.db, home, { date, slot, meal_id: mealId });
	if (!result.ok) throw new Error(result.reason);
	return result.id;
}

/** Item ids and sort_order of one slot, in order. */
async function group(date: string, slot: Slot) {
	return await t.db
		.select({ id: plannedItem.id, sort_order: plannedItem.sort_order })
		.from(plannedItem)
		.where(and(eq(plannedItem.date, date), eq(plannedItem.slot, slot)))
		.orderBy(asc(plannedItem.sort_order));
}

const orders = async (date: string, slot: Slot) =>
	(await group(date, slot)).map((r) => r.sort_order);
const ids = async (date: string, slot: Slot) => (await group(date, slot)).map((r) => r.id);

/** Creates and plans meals one after another so the slot order is deterministic. */
async function planAll(names: string[], date = DAY, slot: Slot = 'dinner') {
	const out: string[] = [];
	for (const n of names) out.push(await plan(await addMeal(home, n), date, slot));
	return out;
}

beforeEach(async () => {
	home = await addHousehold('Home');
	other = await addHousehold('Other');
});

describe('createPlannedItem', () => {
	it('appends several meals to one slot in order', async () => {
		const a = await plan(await addMeal(home, 'Pasta'));
		const b = await plan(await addMeal(home, 'Salat'));
		const c = await plan(await addMeal(home, 'Suppe'));
		expect(await ids(DAY, 'dinner')).toEqual([a, b, c]);
		expect(await orders(DAY, 'dinner')).toEqual([0, 1, 2]);
		expect((await listPlan(t.db, home, DAY, DAY)).map((i) => i.meal.name)).toEqual([
			'Pasta',
			'Salat',
			'Suppe'
		]);
	});

	it('rejects a meal from another household', async () => {
		const foreign = await addMeal(other, 'Fremd');
		const result = await createPlannedItem(t.db, home, {
			date: DAY,
			slot: 'lunch',
			meal_id: foreign
		});
		expect(result).toEqual({ ok: false, reason: 'invalid_meal' });
		expect(await t.db.select().from(plannedItem)).toHaveLength(0);
	});

	it('rejects a cook from another household and accepts an unset or own cook', async () => {
		const mealId = await addMeal(home, 'Pasta');
		const stranger = await addUser(other, 'Fremd');
		const own = await addUser(home, 'Anna');
		expect(
			await createPlannedItem(t.db, home, {
				date: DAY,
				slot: 'lunch',
				meal_id: mealId,
				cook_user_id: stranger
			})
		).toEqual({ ok: false, reason: 'invalid_cook' });
		expect(
			(await createPlannedItem(t.db, home, { date: DAY, slot: 'lunch', meal_id: mealId })).ok
		).toBe(true);
		expect(
			(
				await createPlannedItem(t.db, home, {
					date: DAY,
					slot: 'lunch',
					meal_id: mealId,
					cook_user_id: own
				})
			).ok
		).toBe(true);
		expect((await listPlan(t.db, home, DAY, DAY)).map((i) => i.cook_name)).toEqual([null, 'Anna']);
	});

	it('rejects an invalid date or slot', async () => {
		const mealId = await addMeal(home, 'Pasta');
		expect(
			await createPlannedItem(t.db, home, { date: '2026-02-30', slot: 'lunch', meal_id: mealId })
		).toEqual({ ok: false, reason: 'invalid_target' });
		expect(
			await createPlannedItem(t.db, home, { date: DAY, slot: 'brunch' as Slot, meal_id: mealId })
		).toEqual({ ok: false, reason: 'invalid_target' });
	});
});

describe('move / duplicate / reorder / delete keep sort_order consistent', () => {
	it('moves an item to the end of another slot and closes the gap', async () => {
		const [a, b, c] = await planAll(['A', 'B', 'C']);
		const [d] = await planAll(['D'], NEXT, 'lunch');
		expect((await movePlannedItem(t.db, home, a, { date: NEXT, slot: 'lunch' })).ok).toBe(true);
		expect(await ids(DAY, 'dinner')).toEqual([b, c]);
		expect(await orders(DAY, 'dinner')).toEqual([0, 1]);
		expect(await ids(NEXT, 'lunch')).toEqual([d, a]);
		expect(await orders(NEXT, 'lunch')).toEqual([0, 1]);
	});

	it('duplicates an item with its note and cook to the end of a slot', async () => {
		const cook = await addUser(home, 'Ben');
		const a = await plan(await addMeal(home, 'A'));
		await updatePlannedItem(t.db, home, a, { note: 'extra scharf', cook_user_id: cook });
		const b = await plan(await addMeal(home, 'B'), NEXT);
		const result = await duplicatePlannedItem(t.db, home, a, { date: NEXT, slot: 'dinner' });
		if (!result.ok) throw new Error(result.reason);
		expect(await ids(NEXT, 'dinner')).toEqual([b, result.id]);
		expect(await orders(NEXT, 'dinner')).toEqual([0, 1]);
		const copy = (await listPlan(t.db, home, NEXT, NEXT))[1];
		expect(copy).toMatchObject({ note: 'extra scharf', cook_user_id: cook });
		expect(await ids(DAY, 'dinner')).toEqual([a]);
	});

	it('reorders up and down and ignores moves past the edge', async () => {
		const [a, b, c] = await planAll(['A', 'B', 'C']);
		await reorderPlannedItem(t.db, home, c, 'up');
		expect(await ids(DAY, 'dinner')).toEqual([a, c, b]);
		await reorderPlannedItem(t.db, home, a, 'up');
		expect(await ids(DAY, 'dinner')).toEqual([a, c, b]);
		await reorderPlannedItem(t.db, home, a, 'down');
		expect(await ids(DAY, 'dinner')).toEqual([c, a, b]);
		expect(await orders(DAY, 'dinner')).toEqual([0, 1, 2]);
	});

	it('deletes an item and renumbers the rest', async () => {
		const [a, b, c] = await planAll(['A', 'B', 'C']);
		expect((await deletePlannedItem(t.db, home, b)).ok).toBe(true);
		expect(await ids(DAY, 'dinner')).toEqual([a, c]);
		expect(await orders(DAY, 'dinner')).toEqual([0, 1]);
	});
});

describe('restorePlannedItem', () => {
	async function removeMiddle() {
		const cook = await addUser(home, 'Anna');
		const [a, b, c] = await planAll(['A', 'B', 'C']);
		await updatePlannedItem(t.db, home, b, { note: 'doppelt', cook_user_id: cook });
		const before = await listPlan(t.db, home, DAY, DAY);
		const result = await deletePlannedItem(t.db, home, b);
		if (!result.ok) throw new Error(result.reason);
		return { a, b, c, before, removed: result.removed };
	}

	it('brings an item back with its day, slot, position, note and cook', async () => {
		const { a, b, c, before, removed } = await removeMiddle();
		expect(await restorePlannedItem(t.db, home, removed)).toEqual({ ok: true, id: b });
		expect(await listPlan(t.db, home, DAY, DAY)).toEqual(before);
		// A second "Rückgängig" adds nothing.
		expect(await restorePlannedItem(t.db, home, removed)).toEqual({ ok: true, id: b });
		expect(await ids(DAY, 'dinner')).toEqual([a, b, c]);
		expect(await orders(DAY, 'dinner')).toEqual([0, 1, 2]);
	});

	it('puts the last item back before one that was added since', async () => {
		const [a, b, c] = await planAll(['A', 'B', 'C']);
		const result = await deletePlannedItem(t.db, home, c);
		if (!result.ok) throw new Error(result.reason);
		const [d] = await planAll(['D']);
		expect(await restorePlannedItem(t.db, home, result.removed)).toEqual({ ok: true, id: c });
		expect(await ids(DAY, 'dinner')).toEqual([a, b, c, d]);
		expect(await orders(DAY, 'dinner')).toEqual([0, 1, 2, 3]);
	});

	it('cannot restore into another household', async () => {
		const { a, c, removed } = await removeMiddle();
		expect(await restorePlannedItem(t.db, other, removed)).toEqual({
			ok: false,
			reason: 'invalid_meal'
		});
		const foreign = await addMeal(other, 'Fremd');
		// Own meal, but the cook and the id belong to the other household.
		expect(await restorePlannedItem(t.db, other, { ...removed, meal_id: foreign })).toEqual({
			ok: false,
			reason: 'invalid_cook'
		});
		expect(
			await restorePlannedItem(t.db, other, {
				...removed,
				id: a,
				meal_id: foreign,
				cook_user_id: null
			})
		).toEqual({ ok: false, reason: 'not_found' });
		expect(await ids(DAY, 'dinner')).toEqual([a, c]);
	});
});

describe('household scoping', () => {
	it('cannot read or change items of another household', async () => {
		const a = await plan(await addMeal(home, 'A'));
		expect(await listPlan(t.db, other, DAY, DAY)).toEqual([]);
		// The count behind "später geplant": strictly after the day, own items only.
		const before = '2026-12-20';
		expect(await countPlannedAfter(t.db, home, before)).toBe(1);
		expect(await countPlannedAfter(t.db, home, DAY)).toBe(0);
		expect(await countPlannedAfter(t.db, other, before)).toBe(0);
		const target = { date: NEXT, slot: 'lunch' as const };
		expect(await movePlannedItem(t.db, other, a, target)).toEqual({
			ok: false,
			reason: 'not_found'
		});
		expect(await duplicatePlannedItem(t.db, other, a, target)).toEqual({
			ok: false,
			reason: 'not_found'
		});
		expect(await reorderPlannedItem(t.db, other, a, 'up')).toEqual({
			ok: false,
			reason: 'not_found'
		});
		expect(await updatePlannedItem(t.db, other, a, { note: 'x', cook_user_id: null })).toEqual({
			ok: false,
			reason: 'not_found'
		});
		expect(await deletePlannedItem(t.db, other, a)).toEqual({ ok: false, reason: 'not_found' });
		expect((await listPlan(t.db, home, DAY, DAY)).map((i) => i.id)).toEqual([a]);
	});

	it('rejects a cook from another household when updating', async () => {
		const a = await plan(await addMeal(home, 'A'));
		const stranger = await addUser(other, 'Fremd');
		expect(await updatePlannedItem(t.db, home, a, { note: null, cook_user_id: stranger })).toEqual({
			ok: false,
			reason: 'invalid_cook'
		});
		expect(await listCooks(t.db, home)).toEqual([]);
	});
});

describe('picker', () => {
	it('offers only non-archived meals of the household', async () => {
		await addMeal(home, 'Pasta');
		const archived = await addMeal(home, 'Pastinaken');
		await addMeal(other, 'Pasta fremd');
		await archiveMeal(t.db, home, archived, new Date('2026-12-01T00:00:00Z'));
		expect((await listPickerMeals(t.db, home)).map((m) => m.name)).toEqual(['Pasta']);
	});

	it('keeps rendering items whose meal was archived later, but does not plan archived meals', async () => {
		const mealId = await addMeal(home, 'Alt');
		await plan(mealId);
		await archiveMeal(t.db, home, mealId, new Date('2026-12-01T00:00:00Z'));
		const [item] = await listPlan(t.db, home, DAY, DAY);
		expect(item.meal.archived_at).not.toBeNull();
		expect(
			await createPlannedItem(t.db, home, { date: DAY, slot: 'lunch', meal_id: mealId })
		).toEqual({
			ok: false,
			reason: 'invalid_meal'
		});
	});

	it('quick-creates a meal from the typed name and plans it in one step', async () => {
		await plan(await addMeal(home, 'Erst'), DAY, 'lunch');
		const result = await quickCreateAndPlan(t.db, home, '  Linsen-Dal ', {
			date: DAY,
			slot: 'lunch'
		});
		if (!result.ok) throw new Error(result.reason);
		expect(await getMeal(t.db, home, result.mealId!)).toMatchObject({
			name: 'Linsen-Dal',
			notes: null
		});
		expect((await listPlan(t.db, home, DAY, DAY)).map((i) => [i.meal.name, i.sort_order])).toEqual([
			['Erst', 0],
			['Linsen-Dal', 1]
		]);
	});

	it('quick-create creates nothing for a blank name or a foreign cook', async () => {
		const stranger = await addUser(other, 'Fremd');
		expect((await quickCreateAndPlan(t.db, home, '   ', { date: DAY, slot: 'lunch' })).ok).toBe(
			false
		);
		expect(
			await quickCreateAndPlan(t.db, home, 'Dal', {
				date: DAY,
				slot: 'lunch',
				cook_user_id: stranger
			})
		).toEqual({ ok: false, reason: 'invalid_cook' });
		expect(await t.db.select().from(meal)).toHaveLength(0);
	});
});

describe('overlapping writes to one slot', () => {
	const ROUNDS = 10;
	const day = (round: number) => `2027-01-${String(round + 1).padStart(2, '0')}`;

	it('parallel deletes and reorders of different items all succeed', async () => {
		for (let round = 0; round < ROUNDS; round++) {
			const [a, b, c, d] = await planAll(['A', 'B', 'C', 'D'], day(round));
			const reordered = await Promise.all([
				reorderPlannedItem(t.db, home, b, 'up'),
				reorderPlannedItem(t.db, home, d, 'up')
			]);
			const removed = await Promise.all([
				deletePlannedItem(t.db, home, a),
				deletePlannedItem(t.db, home, c)
			]);
			expect([...reordered, ...removed].map((r) => r.ok)).toEqual([true, true, true, true]);
			expect(await orders(day(round), 'dinner')).toEqual([0, 1]);
		}
	});

	it('parallel adds number the items without gaps or duplicates', async () => {
		const mealId = await addMeal(home, 'Pasta');
		for (let round = 0; round < ROUNDS; round++) {
			await Promise.all(Array.from({ length: 8 }, () => plan(mealId, day(round))));
			expect(await orders(day(round), 'dinner')).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
		}
	});
});
