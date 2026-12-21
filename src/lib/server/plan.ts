// Plan data access: planned items in day slots. Every function takes (db, householdId, ...):
// householdId always comes from locals, and every query and write is scoped to it.
// Within one (date, slot) the items' sort_order is kept contiguous (0..n-1) after every write.
// Concurrent edits are last-write-wins; there is no locking.
import { and, asc, eq, gte, isNull, lte, max } from 'drizzle-orm';
import { isIsoDate } from '#lib/date.ts';
import { mealSchema } from '#lib/meal-schema.ts';
import type { Db } from './db/index';
import { meal, plannedItem, slots, user, type Slot } from './db/schema';
import { createMeal, listMeals } from './meals';

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
type Conn = Db | Tx;

export type PlanTarget = { date: string; slot: Slot };

export type PlannedItemView = {
	id: string;
	date: string;
	slot: Slot;
	sort_order: number;
	note: string | null;
	cook_user_id: string | null;
	cook_name: string | null;
	meal: { id: string; name: string; image: string | null; archived_at: Date | null };
};

export type Cook = { id: string; name: string };
export type PickerMeal = { id: string; name: string; image: string | null };

export type PlanFailure = 'not_found' | 'invalid_target' | 'invalid_meal' | 'invalid_cook';
export type PlanResult = { ok: true; id: string } | { ok: false; reason: PlanFailure };

const fail = (reason: PlanFailure): PlanResult => ({ ok: false, reason });

export function isSlot(value: unknown): value is Slot {
	return typeof value === 'string' && (slots as readonly string[]).includes(value);
}

function isTarget(target: PlanTarget): boolean {
	return isIsoDate(target.date) && isSlot(target.slot);
}

const itemIn = (householdId: string, id: string) =>
	and(eq(plannedItem.id, id), eq(plannedItem.household_id, householdId));

const groupOf = (householdId: string, { date, slot }: PlanTarget) =>
	and(
		eq(plannedItem.household_id, householdId),
		eq(plannedItem.date, date),
		eq(plannedItem.slot, slot)
	);

function mealBelongs(db: Conn, householdId: string, mealId: string, activeOnly: boolean) {
	return !!db
		.select({ id: meal.id })
		.from(meal)
		.where(
			and(
				eq(meal.id, mealId),
				eq(meal.household_id, householdId),
				activeOnly ? isNull(meal.archived_at) : undefined
			)
		)
		.get();
}

/** null (unspecified cook) is always fine; otherwise the user must be in the household. */
function cookBelongs(db: Conn, householdId: string, userId: string | null): boolean {
	if (userId === null) return true;
	return !!db
		.select({ id: user.id })
		.from(user)
		.where(and(eq(user.id, userId), eq(user.household_id, householdId)))
		.get();
}

function nextSortOrder(db: Conn, householdId: string, target: PlanTarget): number {
	const row = db
		.select({ max: max(plannedItem.sort_order) })
		.from(plannedItem)
		.where(groupOf(householdId, target))
		.get();
	return row?.max === null || row?.max === undefined ? 0 : row.max + 1;
}

/** Rewrites sort_order as 0..n-1 in the current order (ties broken by creation). */
function renumber(db: Conn, householdId: string, target: PlanTarget, orderedIds?: string[]) {
	const ids =
		orderedIds ??
		db
			.select({ id: plannedItem.id })
			.from(plannedItem)
			.where(groupOf(householdId, target))
			.orderBy(asc(plannedItem.sort_order), asc(plannedItem.created_at), asc(plannedItem.id))
			.all()
			.map((r) => r.id);
	ids.forEach((id, i) => {
		db.update(plannedItem).set({ sort_order: i }).where(itemIn(householdId, id)).run();
	});
}

function getItemRow(db: Conn, householdId: string, id: string) {
	return db.select().from(plannedItem).where(itemIn(householdId, id)).get();
}

/** Users of the household, the options for "who cooks". */
export function listCooks(db: Db, householdId: string): Cook[] {
	return db
		.select({ id: user.id, name: user.name })
		.from(user)
		.where(eq(user.household_id, householdId))
		.orderBy(asc(user.name))
		.all();
}

/** Non-archived meals offered by the slot picker, optionally filtered by name. */
export function listPickerMeals(db: Db, householdId: string, query?: string): PickerMeal[] {
	return listMeals(db, householdId, { query }).map(({ id, name, image }) => ({ id, name, image }));
}

/** Planned items from `from` to `to` (inclusive), by date, slot and sort_order. */
export function listPlan(db: Db, householdId: string, from: string, to: string): PlannedItemView[] {
	const rows = db
		.select({
			id: plannedItem.id,
			date: plannedItem.date,
			slot: plannedItem.slot,
			sort_order: plannedItem.sort_order,
			note: plannedItem.note,
			cook_user_id: plannedItem.cook_user_id,
			cook_name: user.name,
			meal_id: meal.id,
			meal_name: meal.name,
			meal_image: meal.image,
			meal_archived_at: meal.archived_at
		})
		.from(plannedItem)
		.innerJoin(meal, eq(meal.id, plannedItem.meal_id))
		.leftJoin(user, eq(user.id, plannedItem.cook_user_id))
		.where(
			and(
				eq(plannedItem.household_id, householdId),
				gte(plannedItem.date, from),
				lte(plannedItem.date, to)
			)
		)
		.orderBy(asc(plannedItem.date), asc(plannedItem.sort_order), asc(plannedItem.created_at))
		.all();
	return rows
		.map((r) => ({
			id: r.id,
			date: r.date,
			slot: r.slot,
			sort_order: r.sort_order,
			note: r.note,
			cook_user_id: r.cook_user_id,
			cook_name: r.cook_name,
			meal: {
				id: r.meal_id,
				name: r.meal_name,
				image: r.meal_image,
				archived_at: r.meal_archived_at
			}
		}))
		.sort(
			(a, b) =>
				a.date.localeCompare(b.date) ||
				slots.indexOf(a.slot) - slots.indexOf(b.slot) ||
				a.sort_order - b.sort_order
		);
}

export type CreateItemInput = PlanTarget & {
	meal_id: string;
	note?: string | null;
	cook_user_id?: string | null;
};

function insertItem(db: Conn, householdId: string, input: CreateItemInput): string {
	const [row] = db
		.insert(plannedItem)
		.values({
			household_id: householdId,
			date: input.date,
			slot: input.slot,
			meal_id: input.meal_id,
			note: cleanNote(input.note),
			cook_user_id: input.cook_user_id ?? null,
			sort_order: nextSortOrder(db, householdId, input)
		})
		.returning({ id: plannedItem.id })
		.all();
	return row.id;
}

function cleanNote(note: string | null | undefined): string | null {
	const trimmed = note?.trim();
	return trimmed ? trimmed : null;
}

/** Plans a non-archived meal of the household at the end of the slot. */
export function createPlannedItem(db: Db, householdId: string, input: CreateItemInput): PlanResult {
	if (!isTarget(input)) return fail('invalid_target');
	return db.transaction((tx) => {
		if (!mealBelongs(tx, householdId, input.meal_id, true)) return fail('invalid_meal');
		if (!cookBelongs(tx, householdId, input.cook_user_id ?? null)) return fail('invalid_cook');
		return { ok: true, id: insertItem(tx, householdId, input) } as const;
	});
}

/** Creates a meal with only the given name and plans it in one step. */
export function quickCreateAndPlan(
	db: Db,
	householdId: string,
	name: string,
	target: PlanTarget & { cook_user_id?: string | null }
): PlanResult & { mealId?: string } {
	if (!isTarget(target)) return fail('invalid_target');
	const parsed = mealSchema.safeParse({ name });
	if (!parsed.success) return fail('invalid_meal');
	if (!cookBelongs(db, householdId, target.cook_user_id ?? null)) return fail('invalid_cook');
	// createMeal opens its own transaction; better-sqlite3 is synchronous, so nothing interleaves.
	const mealId = createMeal(db, householdId, parsed.data);
	const id = insertItem(db, householdId, { ...target, meal_id: mealId });
	return { ok: true, id, mealId };
}

/** Moves an item to the end of another day/slot. Moving into its own slot changes nothing. */
export function movePlannedItem(
	db: Db,
	householdId: string,
	id: string,
	target: PlanTarget
): PlanResult {
	if (!isTarget(target)) return fail('invalid_target');
	return db.transaction((tx) => {
		const item = getItemRow(tx, householdId, id);
		if (!item) return fail('not_found');
		if (item.date === target.date && item.slot === target.slot) return { ok: true, id } as const;
		tx.update(plannedItem)
			.set({
				date: target.date,
				slot: target.slot,
				sort_order: nextSortOrder(tx, householdId, target)
			})
			.where(itemIn(householdId, id))
			.run();
		renumber(tx, householdId, item);
		return { ok: true, id } as const;
	});
}

/** Copies an item (meal, note, cook) to the end of a day/slot; returns the new item's id. */
export function duplicatePlannedItem(
	db: Db,
	householdId: string,
	id: string,
	target: PlanTarget
): PlanResult {
	if (!isTarget(target)) return fail('invalid_target');
	return db.transaction((tx) => {
		const item = getItemRow(tx, householdId, id);
		if (!item) return fail('not_found');
		const newId = insertItem(tx, householdId, {
			...target,
			meal_id: item.meal_id,
			note: item.note,
			cook_user_id: item.cook_user_id
		});
		return { ok: true, id: newId } as const;
	});
}

/** Swaps an item with its neighbour above or below; at the edge nothing changes. */
export function reorderPlannedItem(
	db: Db,
	householdId: string,
	id: string,
	direction: 'up' | 'down'
): PlanResult {
	return db.transaction((tx) => {
		const item = getItemRow(tx, householdId, id);
		if (!item) return fail('not_found');
		const ids = tx
			.select({ id: plannedItem.id })
			.from(plannedItem)
			.where(groupOf(householdId, item))
			.orderBy(asc(plannedItem.sort_order), asc(plannedItem.created_at), asc(plannedItem.id))
			.all()
			.map((r) => r.id);
		const from = ids.indexOf(id);
		const to = direction === 'up' ? from - 1 : from + 1;
		if (to >= 0 && to < ids.length) [ids[from], ids[to]] = [ids[to], ids[from]];
		renumber(tx, householdId, item, ids);
		return { ok: true, id } as const;
	});
}

/** Sets the note and who cooks (null = unspecified). */
export function updatePlannedItem(
	db: Db,
	householdId: string,
	id: string,
	input: { note: string | null; cook_user_id: string | null }
): PlanResult {
	return db.transaction((tx) => {
		if (!getItemRow(tx, householdId, id)) return fail('not_found');
		if (!cookBelongs(tx, householdId, input.cook_user_id)) return fail('invalid_cook');
		tx.update(plannedItem)
			.set({ note: cleanNote(input.note), cook_user_id: input.cook_user_id })
			.where(itemIn(householdId, id))
			.run();
		return { ok: true, id } as const;
	});
}

/** Removes an item; this is also how eaten history is corrected. */
export function deletePlannedItem(db: Db, householdId: string, id: string): PlanResult {
	return db.transaction((tx) => {
		const item = getItemRow(tx, householdId, id);
		if (!item) return fail('not_found');
		tx.delete(plannedItem).where(itemIn(householdId, id)).run();
		renumber(tx, householdId, item);
		return { ok: true, id } as const;
	});
}
