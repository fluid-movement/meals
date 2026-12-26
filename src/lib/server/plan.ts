// Plan data access: planned items in day slots. Every function takes (db, householdId, ...):
// householdId always comes from locals, and every query and write is scoped to it.
// Within one (date, slot) the items' sort_order is kept contiguous (0..n-1) after every write.
// householdWrite runs writes one after another, so each one reads the slot as the previous one left
// it; concurrent edits of one item are last-write-wins.
import { and, asc, count, eq, gt, gte, isNull, lte, max } from 'drizzle-orm';
import { isIsoDate } from '#lib/date.ts';
import { mealSchema } from '#lib/meal-schema.ts';
import { SLOTS } from '#lib/plan-view.ts';
import type { Db } from './db/index';
import { meal, plannedItem, user, type Slot } from './db/schema';
import { householdWrite, type ReadDb } from './db/write';
import { createMeal } from './meals';
import { listMeals } from './search';

export type PlanTarget = { date: string; slot: Slot };

export type PlannedItemView = {
	id: string;
	date: string;
	slot: Slot;
	sort_order: number;
	note: string | null;
	cook_user_id: string | null;
	cook_name: string | null;
	meal: { id: string; name: string; archived_at: Date | null };
};

export type Cook = { id: string; name: string };
export type PickerMeal = { id: string; name: string };

export type PlanFailure = 'not_found' | 'invalid_target' | 'invalid_meal' | 'invalid_cook';
export type PlanResult = { ok: true; id: string } | { ok: false; reason: PlanFailure };

const fail = (reason: PlanFailure): PlanResult => ({ ok: false, reason });

export function isSlot(value: unknown): value is Slot {
	return typeof value === 'string' && (SLOTS as readonly string[]).includes(value);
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

async function mealBelongs(db: ReadDb, householdId: string, mealId: string, activeOnly: boolean) {
	const [row] = await db
		.select({ id: meal.id })
		.from(meal)
		.where(
			and(
				eq(meal.id, mealId),
				eq(meal.household_id, householdId),
				activeOnly ? isNull(meal.archived_at) : undefined
			)
		);
	return !!row;
}

/** null (unspecified cook) is always fine; otherwise the user must be in the household. */
async function cookBelongs(
	db: ReadDb,
	householdId: string,
	userId: string | null
): Promise<boolean> {
	if (userId === null) return true;
	const [row] = await db
		.select({ id: user.id })
		.from(user)
		.where(and(eq(user.id, userId), eq(user.household_id, householdId)));
	return !!row;
}

async function nextSortOrder(db: ReadDb, householdId: string, target: PlanTarget): Promise<number> {
	const [row] = await db
		.select({ max: max(plannedItem.sort_order) })
		.from(plannedItem)
		.where(groupOf(householdId, target));
	return row?.max === null || row?.max === undefined ? 0 : row.max + 1;
}

/** Ids of a slot's items in their current order (ties broken by creation, then id). */
async function orderedIds(db: ReadDb, householdId: string, target: PlanTarget): Promise<string[]> {
	const rows = await db
		.select({ id: plannedItem.id })
		.from(plannedItem)
		.where(groupOf(householdId, target))
		.orderBy(asc(plannedItem.sort_order), asc(plannedItem.created_at), asc(plannedItem.id));
	return rows.map((r) => r.id);
}

/** Rewrites sort_order as 0..n-1 in the current order, or in the given order. */
async function renumber(tx: Db, householdId: string, target: PlanTarget, ids?: string[]) {
	const ordered = ids ?? (await orderedIds(tx, householdId, target));
	for (const [i, id] of ordered.entries()) {
		await tx.update(plannedItem).set({ sort_order: i }).where(itemIn(householdId, id));
	}
}

async function getItemRow(db: ReadDb, householdId: string, id: string) {
	const [row] = await db.select().from(plannedItem).where(itemIn(householdId, id));
	return row;
}

/** Users of the household, the options for "who cooks". */
export function listCooks(db: ReadDb, householdId: string): Promise<Cook[]> {
	return db
		.select({ id: user.id, name: user.name })
		.from(user)
		.where(eq(user.household_id, householdId))
		.orderBy(asc(user.name), asc(user.id));
}

/** All non-archived meals, for the slot picker, which searches in them itself. */
export async function listPickerMeals(db: ReadDb, householdId: string): Promise<PickerMeal[]> {
	const meals = await listMeals(db, householdId);
	return meals.map(({ id, name }) => ({ id, name }));
}

/** Planned items from `from` to `to` (inclusive), by date and sort_order (the UI groups by slot). */
export async function listPlan(
	db: ReadDb,
	householdId: string,
	from: string,
	to: string
): Promise<PlannedItemView[]> {
	const rows = await db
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
		.orderBy(
			asc(plannedItem.date),
			asc(plannedItem.sort_order),
			asc(plannedItem.created_at),
			asc(plannedItem.id)
		);
	return rows.map((r) => ({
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
			archived_at: r.meal_archived_at
		}
	}));
}

/** How many items are planned after `date`. */
export async function countPlannedAfter(
	db: ReadDb,
	householdId: string,
	date: string
): Promise<number> {
	const [row] = await db
		.select({ n: count() })
		.from(plannedItem)
		.where(and(eq(plannedItem.household_id, householdId), gt(plannedItem.date, date)));
	return row.n;
}

export type CreateItemInput = PlanTarget & {
	meal_id: string;
	note?: string | null;
	cook_user_id?: string | null;
};

async function insertItem(tx: Db, householdId: string, input: CreateItemInput): Promise<string> {
	const [row] = await tx
		.insert(plannedItem)
		.values({
			household_id: householdId,
			date: input.date,
			slot: input.slot,
			meal_id: input.meal_id,
			note: cleanNote(input.note),
			cook_user_id: input.cook_user_id ?? null,
			sort_order: await nextSortOrder(tx, householdId, input)
		})
		.returning({ id: plannedItem.id });
	return row.id;
}

function cleanNote(note: string | null | undefined): string | null {
	const trimmed = note?.trim();
	return trimmed ? trimmed : null;
}

/** Plans a non-archived meal of the household at the end of the slot. */
export async function createPlannedItem(
	db: ReadDb,
	householdId: string,
	input: CreateItemInput
): Promise<PlanResult> {
	if (!isTarget(input)) return fail('invalid_target');
	return householdWrite(db, householdId, async (tx) => {
		if (!(await mealBelongs(tx, householdId, input.meal_id, true))) return fail('invalid_meal');
		if (!(await cookBelongs(tx, householdId, input.cook_user_id ?? null))) {
			return fail('invalid_cook');
		}
		return { ok: true, id: await insertItem(tx, householdId, input) } as const;
	});
}

/** Creates a meal with only the given name and plans it, in one transaction. */
export async function quickCreateAndPlan(
	db: ReadDb,
	householdId: string,
	name: string,
	target: PlanTarget & { cook_user_id?: string | null }
): Promise<PlanResult & { mealId?: string }> {
	if (!isTarget(target)) return fail('invalid_target');
	const parsed = mealSchema.safeParse({ name });
	if (!parsed.success) return fail('invalid_meal');
	return householdWrite(db, householdId, async (tx) => {
		if (!(await cookBelongs(tx, householdId, target.cook_user_id ?? null))) {
			return fail('invalid_cook');
		}
		const mealId = await createMeal(tx, householdId, parsed.data);
		const id = await insertItem(tx, householdId, { ...target, meal_id: mealId });
		return { ok: true, id, mealId } as const;
	});
}

/** Moves an item to the end of another day/slot. Moving into its own slot changes nothing. */
export async function movePlannedItem(
	db: ReadDb,
	householdId: string,
	id: string,
	target: PlanTarget
): Promise<PlanResult> {
	if (!isTarget(target)) return fail('invalid_target');
	return householdWrite(db, householdId, async (tx) => {
		const item = await getItemRow(tx, householdId, id);
		if (!item) return fail('not_found');
		if (item.date === target.date && item.slot === target.slot) return { ok: true, id } as const;
		await tx
			.update(plannedItem)
			.set({
				date: target.date,
				slot: target.slot,
				sort_order: await nextSortOrder(tx, householdId, target)
			})
			.where(itemIn(householdId, id));
		await renumber(tx, householdId, item);
		return { ok: true, id } as const;
	});
}

/** Copies an item (meal, note, cook) to the end of a day/slot; returns the new item's id. */
export async function duplicatePlannedItem(
	db: ReadDb,
	householdId: string,
	id: string,
	target: PlanTarget
): Promise<PlanResult> {
	if (!isTarget(target)) return fail('invalid_target');
	return householdWrite(db, householdId, async (tx) => {
		const item = await getItemRow(tx, householdId, id);
		if (!item) return fail('not_found');
		const newId = await insertItem(tx, householdId, {
			...target,
			meal_id: item.meal_id,
			note: item.note,
			cook_user_id: item.cook_user_id
		});
		return { ok: true, id: newId } as const;
	});
}

/** Swaps an item with its neighbour above or below; at the edge nothing changes. */
export async function reorderPlannedItem(
	db: ReadDb,
	householdId: string,
	id: string,
	direction: 'up' | 'down'
): Promise<PlanResult> {
	return householdWrite(db, householdId, async (tx) => {
		const item = await getItemRow(tx, householdId, id);
		if (!item) return fail('not_found');
		const ids = await orderedIds(tx, householdId, item);
		const from = ids.indexOf(id);
		const to = direction === 'up' ? from - 1 : from + 1;
		if (to >= 0 && to < ids.length) [ids[from], ids[to]] = [ids[to], ids[from]];
		await renumber(tx, householdId, item, ids);
		return { ok: true, id } as const;
	});
}

/** Sets the note and who cooks (null = unspecified). */
export async function updatePlannedItem(
	db: ReadDb,
	householdId: string,
	id: string,
	input: { note: string | null; cook_user_id: string | null }
): Promise<PlanResult> {
	return householdWrite(db, householdId, async (tx) => {
		if (!(await getItemRow(tx, householdId, id))) return fail('not_found');
		if (!(await cookBelongs(tx, householdId, input.cook_user_id))) return fail('invalid_cook');
		await tx
			.update(plannedItem)
			.set({ note: cleanNote(input.note), cook_user_id: input.cook_user_id })
			.where(itemIn(householdId, id));
		return { ok: true, id } as const;
	});
}

/** What a removed item needs to come back exactly; `sort_order` is its place in the slot. */
export type RemovedItem = {
	id: string;
	date: string;
	slot: Slot;
	sort_order: number;
	note: string | null;
	cook_user_id: string | null;
	meal_id: string;
};

/** Removes an item; this is also how eaten history is corrected. */
export async function deletePlannedItem(
	db: ReadDb,
	householdId: string,
	id: string
): Promise<{ ok: true; id: string; removed: RemovedItem } | { ok: false; reason: PlanFailure }> {
	return householdWrite(db, householdId, async (tx) => {
		const item = await getItemRow(tx, householdId, id);
		if (!item) return { ok: false, reason: 'not_found' } as const;
		await tx.delete(plannedItem).where(itemIn(householdId, id));
		await renumber(tx, householdId, item);
		const { date, slot, sort_order, note, cook_user_id, meal_id } = item;
		const removed = { id, date, slot, sort_order, note, cook_user_id, meal_id };
		return { ok: true, id, removed } as const;
	});
}

/**
 * Undoes a removal: re-inserts the item under its old id at its old place in the slot. The values
 * come back from the client, so they are checked like any input. The meal may have been archived
 * since. Restoring an item that is already there changes nothing.
 */
export async function restorePlannedItem(
	db: ReadDb,
	householdId: string,
	item: RemovedItem
): Promise<PlanResult> {
	if (!isTarget(item)) return fail('invalid_target');
	if (!item.id || !Number.isInteger(item.sort_order) || item.sort_order < 0) {
		return fail('not_found');
	}
	return householdWrite(db, householdId, async (tx) => {
		if (!(await mealBelongs(tx, householdId, item.meal_id, false))) return fail('invalid_meal');
		if (!(await cookBelongs(tx, householdId, item.cook_user_id))) return fail('invalid_cook');
		const inserted = await tx
			.insert(plannedItem)
			.values({ ...item, note: cleanNote(item.note), household_id: householdId })
			.onConflictDoNothing()
			.returning({ id: plannedItem.id });
		if (inserted.length === 0) {
			// Already restored, or the id is taken by a row this household cannot see.
			return (await getItemRow(tx, householdId, item.id))
				? ({ ok: true, id: item.id } as const)
				: fail('not_found');
		}
		const ids = (await orderedIds(tx, householdId, item)).filter((other) => other !== item.id);
		ids.splice(item.sort_order, 0, item.id);
		await renumber(tx, householdId, item, ids);
		return { ok: true, id: item.id } as const;
	});
}
