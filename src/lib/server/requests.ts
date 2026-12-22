// Meal requests ("Wünsche"): at most one open request per library meal. Every function takes
// (db, householdId, ...): householdId always comes from locals, and every query is scoped to it.
// A row in requested_meal is an open request; fulfilled or removed requests are deleted.
import { and, asc, eq, gte, isNull, min } from 'drizzle-orm';
import type { Db } from './db/index';
import { meal, plannedItem, requestedMeal, user } from './db/schema';
import { lockPlan } from './locks';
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
): Promise<RequestResult> {
	return db.transaction(async (tx) => {
		const [found] = await tx
			.select({ id: meal.id })
			.from(meal)
			.where(and(eq(meal.id, mealId), eq(meal.household_id, householdId), isNull(meal.archived_at)))
			.for('share');
		if (!found) return 'invalid_meal';
		const inserted = await tx
			.insert(requestedMeal)
			.values({
				household_id: householdId,
				meal_id: mealId,
				requested_by: userId,
				note: cleanNote(note)
			})
			.onConflictDoNothing()
			.returning({ id: requestedMeal.id });
		return inserted.length > 0 ? 'created' : 'exists';
	});
}

/** What a removed request needs to come back exactly. */
export type RemovedRequest = {
	meal_id: string;
	requested_at: Date;
	requested_by: string | null;
	note: string | null;
};

/** Deletes an open request and returns it; null when it is not in this household. */
export async function removeRequest(
	db: Db,
	householdId: string,
	requestId: string
): Promise<RemovedRequest | null> {
	const [removed] = await db
		.delete(requestedMeal)
		.where(and(eq(requestedMeal.id, requestId), eq(requestedMeal.household_id, householdId)))
		.returning({
			meal_id: requestedMeal.meal_id,
			requested_at: requestedMeal.requested_at,
			requested_by: requestedMeal.requested_by,
			note: requestedMeal.note
		});
	return removed ?? null;
}

/**
 * Undoes a removal. The values come back from the client, so they are checked like any input:
 * the meal must be an active one of the household, a foreign requester is dropped. A meal that
 * was requested again meanwhile keeps the newer request ('exists').
 */
export function restoreRequest(
	db: Db,
	householdId: string,
	request: RemovedRequest
): Promise<RequestResult | 'invalid_date'> {
	if (Number.isNaN(request.requested_at.getTime())) return Promise.resolve('invalid_date');
	return db.transaction(async (tx) => {
		const [found] = await tx
			.select({ id: meal.id })
			.from(meal)
			.where(
				and(
					eq(meal.id, request.meal_id),
					eq(meal.household_id, householdId),
					isNull(meal.archived_at)
				)
			)
			.for('share');
		if (!found) return 'invalid_meal';
		const [requester] = request.requested_by
			? await tx
					.select({ id: user.id })
					.from(user)
					.where(and(eq(user.id, request.requested_by), eq(user.household_id, householdId)))
			: [];
		const inserted = await tx
			.insert(requestedMeal)
			.values({
				household_id: householdId,
				meal_id: request.meal_id,
				requested_at: request.requested_at,
				requested_by: requester?.id ?? null,
				note: cleanNote(request.note)
			})
			.onConflictDoNothing()
			.returning({ id: requestedMeal.id });
		return inserted.length > 0 ? 'created' : 'exists';
	});
}

/** Open requests, oldest first, with the earliest planned date from `today` onward per meal. */
export async function listRequests(
	db: Db,
	householdId: string,
	today: string
): Promise<RequestView[]> {
	const rows = await db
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
		.orderBy(asc(requestedMeal.requested_at), asc(requestedMeal.id));
	if (rows.length === 0) return [];
	const planned = new Map(
		(
			await db
				.select({ meal_id: plannedItem.meal_id, date: min(plannedItem.date) })
				.from(plannedItem)
				.where(and(eq(plannedItem.household_id, householdId), gte(plannedItem.date, today)))
				.groupBy(plannedItem.meal_id)
		).map((r) => [r.meal_id, r.date])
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
): Promise<AssignResult> {
	return db.transaction(async (tx) => {
		// Before the request row: archiveMeal holds the meal and then deletes the request.
		await lockPlan(tx, householdId);
		// Locks the request, so two concurrent assigns cannot both plan it.
		const [request] = await tx
			.select({ id: requestedMeal.id, meal_id: requestedMeal.meal_id })
			.from(requestedMeal)
			.where(and(eq(requestedMeal.id, requestId), eq(requestedMeal.household_id, householdId)))
			.for('update');
		if (!request) return { ok: false, reason: 'request_not_found' } as const;
		// plan.ts opens a nested transaction (a savepoint) on the outer transaction.
		const planned = await createPlannedItem(tx, householdId, {
			...target,
			meal_id: request.meal_id,
			cook_user_id: cookUserId ?? null
		});
		if (!planned.ok) return planned;
		await tx
			.delete(requestedMeal)
			.where(and(eq(requestedMeal.id, requestId), eq(requestedMeal.household_id, householdId)));
		return planned;
	});
}
