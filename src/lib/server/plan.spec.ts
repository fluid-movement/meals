import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { and, asc, eq } from 'drizzle-orm';
import { mealSchema } from '#lib/meal-schema.ts';
import { SLOTS } from '#lib/plan-view.ts';
import { household, meal, plannedItem, slots, user, type Slot } from './db/schema';
import { archiveMeal, createMeal, getMeal } from './meals';
import {
	createPlannedItem,
	deletePlannedItem,
	duplicatePlannedItem,
	listCooks,
	listPickerMeals,
	listPlan,
	movePlannedItem,
	quickCreateAndPlan,
	reorderPlannedItem,
	updatePlannedItem
} from './plan';
import { createTestDb, type TestDb } from './test/db';
import { placeholderAddress } from './username';

let t: TestDb;
let home: string;
let other: string;

const DAY = '2026-12-21';
const NEXT = '2026-12-22';

function addHousehold(name: string): string {
	const [row] = t.db.insert(household).values({ name }).returning().all();
	return row.id;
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

function plan(mealId: string, date = DAY, slot: Slot = 'dinner') {
	const result = createPlannedItem(t.db, home, { date, slot, meal_id: mealId });
	if (!result.ok) throw new Error(result.reason);
	return result.id;
}

/** Item ids and sort_order of one slot, in order. */
function group(date: string, slot: Slot) {
	return t.db
		.select({ id: plannedItem.id, sort_order: plannedItem.sort_order })
		.from(plannedItem)
		.where(and(eq(plannedItem.date, date), eq(plannedItem.slot, slot)))
		.orderBy(asc(plannedItem.sort_order))
		.all();
}

const orders = (date: string, slot: Slot) => group(date, slot).map((r) => r.sort_order);
const ids = (date: string, slot: Slot) => group(date, slot).map((r) => r.id);

beforeEach(() => {
	t = createTestDb();
	home = addHousehold('Home');
	other = addHousehold('Other');
});
afterEach(() => t.cleanup());

it('the client-safe slot list matches the schema', () => {
	expect(SLOTS).toEqual(slots);
});

describe('createPlannedItem', () => {
	it('appends several meals to one slot in order', () => {
		const a = plan(addMeal(home, 'Pasta'));
		const b = plan(addMeal(home, 'Salat'));
		const c = plan(addMeal(home, 'Suppe'));
		expect(ids(DAY, 'dinner')).toEqual([a, b, c]);
		expect(orders(DAY, 'dinner')).toEqual([0, 1, 2]);
		expect(listPlan(t.db, home, DAY, DAY).map((i) => i.meal.name)).toEqual([
			'Pasta',
			'Salat',
			'Suppe'
		]);
	});

	it('rejects a meal from another household', () => {
		const foreign = addMeal(other, 'Fremd');
		const result = createPlannedItem(t.db, home, { date: DAY, slot: 'lunch', meal_id: foreign });
		expect(result).toEqual({ ok: false, reason: 'invalid_meal' });
		expect(t.db.select().from(plannedItem).all()).toHaveLength(0);
	});

	it('rejects a cook from another household and accepts an unset or own cook', () => {
		const mealId = addMeal(home, 'Pasta');
		const stranger = addUser(other, 'Fremd');
		const own = addUser(home, 'Anna');
		expect(
			createPlannedItem(t.db, home, {
				date: DAY,
				slot: 'lunch',
				meal_id: mealId,
				cook_user_id: stranger
			})
		).toEqual({ ok: false, reason: 'invalid_cook' });
		expect(createPlannedItem(t.db, home, { date: DAY, slot: 'lunch', meal_id: mealId }).ok).toBe(
			true
		);
		expect(
			createPlannedItem(t.db, home, {
				date: DAY,
				slot: 'lunch',
				meal_id: mealId,
				cook_user_id: own
			}).ok
		).toBe(true);
		expect(listPlan(t.db, home, DAY, DAY).map((i) => i.cook_name)).toEqual([null, 'Anna']);
	});

	it('rejects an invalid date or slot', () => {
		const mealId = addMeal(home, 'Pasta');
		expect(
			createPlannedItem(t.db, home, { date: '2026-02-30', slot: 'lunch', meal_id: mealId })
		).toEqual({ ok: false, reason: 'invalid_target' });
		expect(
			createPlannedItem(t.db, home, { date: DAY, slot: 'brunch' as Slot, meal_id: mealId })
		).toEqual({ ok: false, reason: 'invalid_target' });
	});
});

describe('move / duplicate / reorder / delete keep sort_order consistent', () => {
	it('moves an item to the end of another slot and closes the gap', () => {
		const [a, b, c] = ['A', 'B', 'C'].map((n) => plan(addMeal(home, n)));
		const d = plan(addMeal(home, 'D'), NEXT, 'lunch');
		expect(movePlannedItem(t.db, home, a, { date: NEXT, slot: 'lunch' }).ok).toBe(true);
		expect(ids(DAY, 'dinner')).toEqual([b, c]);
		expect(orders(DAY, 'dinner')).toEqual([0, 1]);
		expect(ids(NEXT, 'lunch')).toEqual([d, a]);
		expect(orders(NEXT, 'lunch')).toEqual([0, 1]);
	});

	it('duplicates an item with its note and cook to the end of a slot', () => {
		const cook = addUser(home, 'Ben');
		const a = plan(addMeal(home, 'A'));
		updatePlannedItem(t.db, home, a, { note: 'extra scharf', cook_user_id: cook });
		const b = plan(addMeal(home, 'B'), NEXT);
		const result = duplicatePlannedItem(t.db, home, a, { date: NEXT, slot: 'dinner' });
		if (!result.ok) throw new Error(result.reason);
		expect(ids(NEXT, 'dinner')).toEqual([b, result.id]);
		expect(orders(NEXT, 'dinner')).toEqual([0, 1]);
		const copy = listPlan(t.db, home, NEXT, NEXT)[1];
		expect(copy).toMatchObject({ note: 'extra scharf', cook_user_id: cook });
		expect(ids(DAY, 'dinner')).toEqual([a]);
	});

	it('reorders up and down and ignores moves past the edge', () => {
		const [a, b, c] = ['A', 'B', 'C'].map((n) => plan(addMeal(home, n)));
		reorderPlannedItem(t.db, home, c, 'up');
		expect(ids(DAY, 'dinner')).toEqual([a, c, b]);
		reorderPlannedItem(t.db, home, a, 'up');
		expect(ids(DAY, 'dinner')).toEqual([a, c, b]);
		reorderPlannedItem(t.db, home, a, 'down');
		expect(ids(DAY, 'dinner')).toEqual([c, a, b]);
		expect(orders(DAY, 'dinner')).toEqual([0, 1, 2]);
	});

	it('deletes an item and renumbers the rest', () => {
		const [a, b, c] = ['A', 'B', 'C'].map((n) => plan(addMeal(home, n)));
		expect(deletePlannedItem(t.db, home, b).ok).toBe(true);
		expect(ids(DAY, 'dinner')).toEqual([a, c]);
		expect(orders(DAY, 'dinner')).toEqual([0, 1]);
	});
});

describe('household scoping', () => {
	it('cannot read or change items of another household', () => {
		const a = plan(addMeal(home, 'A'));
		expect(listPlan(t.db, other, DAY, DAY)).toEqual([]);
		const target = { date: NEXT, slot: 'lunch' as const };
		expect(movePlannedItem(t.db, other, a, target)).toEqual({ ok: false, reason: 'not_found' });
		expect(duplicatePlannedItem(t.db, other, a, target)).toEqual({
			ok: false,
			reason: 'not_found'
		});
		expect(reorderPlannedItem(t.db, other, a, 'up')).toEqual({ ok: false, reason: 'not_found' });
		expect(updatePlannedItem(t.db, other, a, { note: 'x', cook_user_id: null })).toEqual({
			ok: false,
			reason: 'not_found'
		});
		expect(deletePlannedItem(t.db, other, a)).toEqual({ ok: false, reason: 'not_found' });
		expect(listPlan(t.db, home, DAY, DAY).map((i) => i.id)).toEqual([a]);
	});

	it('rejects a cook from another household when updating', () => {
		const a = plan(addMeal(home, 'A'));
		const stranger = addUser(other, 'Fremd');
		expect(updatePlannedItem(t.db, home, a, { note: null, cook_user_id: stranger })).toEqual({
			ok: false,
			reason: 'invalid_cook'
		});
		expect(listCooks(t.db, home)).toEqual([]);
	});
});

describe('picker', () => {
	it('offers only non-archived meals of the household', () => {
		addMeal(home, 'Pasta');
		const archived = addMeal(home, 'Pastinaken');
		addMeal(other, 'Pasta fremd');
		archiveMeal(t.db, home, archived, new Date('2026-12-01T00:00:00Z'));
		expect(listPickerMeals(t.db, home).map((m) => m.name)).toEqual(['Pasta']);
		expect(listPickerMeals(t.db, home, 'past').map((m) => m.name)).toEqual(['Pasta']);
	});

	it('keeps rendering items whose meal was archived later, but does not plan archived meals', () => {
		const mealId = addMeal(home, 'Alt');
		plan(mealId);
		archiveMeal(t.db, home, mealId, new Date('2026-12-01T00:00:00Z'));
		const [item] = listPlan(t.db, home, DAY, DAY);
		expect(item.meal.archived_at).not.toBeNull();
		expect(createPlannedItem(t.db, home, { date: DAY, slot: 'lunch', meal_id: mealId })).toEqual({
			ok: false,
			reason: 'invalid_meal'
		});
	});

	it('quick-creates a meal from the typed name and plans it in one step', () => {
		plan(addMeal(home, 'Erst'), DAY, 'lunch');
		const result = quickCreateAndPlan(t.db, home, '  Linsen-Dal ', { date: DAY, slot: 'lunch' });
		if (!result.ok) throw new Error(result.reason);
		expect(getMeal(t.db, home, result.mealId!)).toMatchObject({ name: 'Linsen-Dal', notes: null });
		expect(listPlan(t.db, home, DAY, DAY).map((i) => [i.meal.name, i.sort_order])).toEqual([
			['Erst', 0],
			['Linsen-Dal', 1]
		]);
	});

	it('quick-create creates nothing for a blank name or a foreign cook', () => {
		const stranger = addUser(other, 'Fremd');
		expect(quickCreateAndPlan(t.db, home, '   ', { date: DAY, slot: 'lunch' }).ok).toBe(false);
		expect(
			quickCreateAndPlan(t.db, home, 'Dal', { date: DAY, slot: 'lunch', cook_user_id: stranger })
		).toEqual({ ok: false, reason: 'invalid_cook' });
		expect(t.db.select().from(meal).all()).toHaveLength(0);
	});
});
