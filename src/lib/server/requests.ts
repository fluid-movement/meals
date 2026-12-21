// Meal requests ("Wünsche"): at most one open request per library meal. Every function takes
// (db, householdId, ...): householdId always comes from locals, and every query is scoped to it.
// A row in requested_meal is an open request; fulfilled or removed requests are deleted.
import { and, asc, eq, gte, isNull, min } from 'drizzle-orm';
import type { Db } from './db/index';
import { meal, plannedItem, requestedMeal, user } from './db/schema';
import { createPlannedItem, type PlanFailure, type PlanTarget } from './plan';

export type RequestView = {
	id: string;
	note: string | null;
	requested_at: Date;
	requested_by_name: string | null;
	/** Earliest planned date >= today for the meal, if any. */
	planned_date: string | null;
	meal: { id: string; name: string; image: string | null };
};

export type RequestResult = 'created' | 'exists' | 'invalid_meal';
export type AssignResult =
	{ ok: true; id: string } | { ok: false; reason: PlanFailure | 'request_not_found' };

const NOTE_MAX = 500;

function cleanNote(note: string | null | undefined): string | null {
	const trimmed = note?.trim().slice(0, NOTE_MAX);
	return trimmed ? trimmed : null;
}

/**
 * Requests a non-archived meal of the household. A meal that already has an open request keeps
 * the first request unchanged ('exists'); the note is only stored for a new request.
 */
export function requestMeal(
	db: Db,
	householdId: string,
	mealId: string,
	userId: string | null,
	note?: string | null
): RequestResult {
	return db.transaction((tx) => {
		const found = tx
			.select({ id: meal.id })
			.from(meal)
			.where(and(eq(meal.id, mealId), eq(meal.household_id, householdId), isNull(meal.archived_at)))
			.get();
		if (!found) return 'invalid_meal';
		const inserted = tx
			.insert(requestedMeal)
			.values({
				household_id: householdId,
				meal_id: mealId,
				requested_by: userId,
				note: cleanNote(note)
			})
			.onConflictDoNothing()
			.returning({ id: requestedMeal.id })
			.all();
		return inserted.length > 0 ? 'created' : 'exists';
	});
}

/** Deletes an open request; false when it is not in this household. */
export function removeRequest(db: Db, householdId: string, requestId: string): boolean {
	return (
		db
			.delete(requestedMeal)
			.where(and(eq(requestedMeal.id, requestId), eq(requestedMeal.household_id, householdId)))
			.returning({ id: requestedMeal.id })
			.all().length > 0
	);
}

/** Open requests, oldest first, with the earliest planned date from `today` onward per meal. */
export function listRequests(db: Db, householdId: string, today: string): RequestView[] {
	const rows = db
		.select({
			id: requestedMeal.id,
			note: requestedMeal.note,
			requested_at: requestedMeal.requested_at,
			requested_by_name: user.name,
			meal_id: meal.id,
			meal_name: meal.name,
			meal_image: meal.image
		})
		.from(requestedMeal)
		.innerJoin(meal, and(eq(meal.id, requestedMeal.meal_id), isNull(meal.archived_at)))
		.leftJoin(user, eq(user.id, requestedMeal.requested_by))
		.where(eq(requestedMeal.household_id, householdId))
		.orderBy(asc(requestedMeal.requested_at), asc(requestedMeal.id))
		.all();
	if (rows.length === 0) return [];
	const planned = new Map(
		db
			.select({ meal_id: plannedItem.meal_id, date: min(plannedItem.date) })
			.from(plannedItem)
			.where(and(eq(plannedItem.household_id, householdId), gte(plannedItem.date, today)))
			.groupBy(plannedItem.meal_id)
			.all()
			.map((r) => [r.meal_id, r.date])
	);
	return rows.map((r) => ({
		id: r.id,
		note: r.note,
		requested_at: r.requested_at,
		requested_by_name: r.requested_by_name,
		planned_date: planned.get(r.meal_id) ?? null,
		meal: { id: r.meal_id, name: r.meal_name, image: r.meal_image }
	}));
}

/**
 * Plans the requested meal (via plan.ts) and deletes the request in one transaction. On any
 * failure nothing changes and the request stays.
 */
export function assignRequest(
	db: Db,
	householdId: string,
	requestId: string,
	target: PlanTarget,
	cookUserId?: string | null
): AssignResult {
	return db.transaction((tx) => {
		const request = tx
			.select({ id: requestedMeal.id, meal_id: requestedMeal.meal_id })
			.from(requestedMeal)
			.where(and(eq(requestedMeal.id, requestId), eq(requestedMeal.household_id, householdId)))
			.get();
		if (!request) return { ok: false, reason: 'request_not_found' } as const;
		// plan.ts opens a nested transaction (a savepoint) on the outer transaction.
		const planned = createPlannedItem(tx as unknown as Db, householdId, {
			...target,
			meal_id: request.meal_id,
			cook_user_id: cookUserId ?? null
		});
		if (!planned.ok) return planned;
		tx.delete(requestedMeal)
			.where(and(eq(requestedMeal.id, requestId), eq(requestedMeal.household_id, householdId)))
			.run();
		return planned;
	});
}
