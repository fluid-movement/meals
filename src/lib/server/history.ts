// Eaten history derived from the plan: a planned_item dated today or earlier counts as eaten
// (today included). Nothing is stored separately; deleting the planned item corrects history.
// `today` is always passed in (event.locals.today), never read from the clock here.
import { and, desc, eq, inArray, lte, max, count, gte, sql } from 'drizzle-orm';
import type { Db } from './db/index';
import { plannedItem, type Slot } from './db/schema';

export type HistoryEntry = { id: string; date: string; slot: Slot; note: string | null };

/** Latest eaten date per meal id. Meals never eaten are absent from the map. */
export async function lastEaten(
	db: Db,
	householdId: string,
	mealIds: string[],
	today: string
): Promise<Map<string, string>> {
	if (mealIds.length === 0) return new Map();
	const rows = await db
		.select({ meal_id: plannedItem.meal_id, last: max(plannedItem.date) })
		.from(plannedItem)
		.where(
			and(
				eq(plannedItem.household_id, householdId),
				inArray(plannedItem.meal_id, mealIds),
				lte(plannedItem.date, today)
			)
		)
		.groupBy(plannedItem.meal_id);
	const result = new Map<string, string>();
	for (const row of rows) if (row.last) result.set(row.meal_id, row.last);
	return result;
}

/** Times eaten per meal id (optionally only on or after `sinceDate`). Never-eaten meals are absent. */
export async function timesEaten(
	db: Db,
	householdId: string,
	mealIds: string[],
	today: string,
	sinceDate?: string
): Promise<Map<string, number>> {
	if (mealIds.length === 0) return new Map();
	const rows = await db
		.select({ meal_id: plannedItem.meal_id, n: count() })
		.from(plannedItem)
		.where(
			and(
				eq(plannedItem.household_id, householdId),
				inArray(plannedItem.meal_id, mealIds),
				lte(plannedItem.date, today),
				sinceDate ? gte(plannedItem.date, sinceDate) : undefined
			)
		)
		.groupBy(plannedItem.meal_id);
	return new Map(rows.map((row) => [row.meal_id, row.n]));
}

const SLOT_ORDER = sql`case ${plannedItem.slot}
	when 'breakfast' then 0 when 'lunch' then 1 when 'dinner' then 2 else 3 end`;

/** Every time the meal was eaten, newest first (date desc, then later slot first). */
export function mealHistory(
	db: Db,
	householdId: string,
	mealId: string,
	today: string
): Promise<HistoryEntry[]> {
	return db
		.select({
			id: plannedItem.id,
			date: plannedItem.date,
			slot: plannedItem.slot,
			note: plannedItem.note
		})
		.from(plannedItem)
		.where(
			and(
				eq(plannedItem.household_id, householdId),
				eq(plannedItem.meal_id, mealId),
				lte(plannedItem.date, today)
			)
		)
		.orderBy(
			desc(plannedItem.date),
			desc(SLOT_ORDER),
			desc(plannedItem.sort_order),
			desc(plannedItem.id)
		);
}
