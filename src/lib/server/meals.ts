// Meal data access. Every function takes (db, householdId, ...): householdId always comes from
// locals, and every query and write is scoped to it.
import { and, asc, eq, isNotNull, isNull, or, sql } from 'drizzle-orm';
import type { MealInput } from '#lib/meal-schema.ts';
import { normalizeName, normalizeUrl } from '#lib/normalize.ts';
import type { Db } from './db/index';
import { meal, mealUrl, requestedMeal } from './db/schema';
import { lockPlan } from './locks';
import { contains, fuzzyName, substringFirst } from './name-match';

export type Meal = typeof meal.$inferSelect;
export type MealUrl = Pick<typeof mealUrl.$inferSelect, 'id' | 'url' | 'sort_order'>;
export type MealWithUrls = Meal & { urls: MealUrl[] };
export type MealListItem = Pick<
	Meal,
	| 'id'
	| 'name'
	| 'image'
	| 'effort'
	| 'prep_minutes'
	| 'cook_minutes'
	| 'book_title'
	| 'archived_at'
	| 'liked'
>;
export type DuplicateMeal = Pick<Meal, 'id' | 'name' | 'archived_at'>;

/** The columns of a meal list row (meal list, search). */
export const mealListColumns = {
	id: meal.id,
	name: meal.name,
	image: meal.image,
	effort: meal.effort,
	prep_minutes: meal.prep_minutes,
	cook_minutes: meal.cook_minutes,
	book_title: meal.book_title,
	archived_at: meal.archived_at,
	liked: meal.liked
};

function mealColumns(input: MealInput) {
	return {
		name: input.name,
		name_normalized: normalizeName(input.name),
		notes: input.notes ?? null,
		effort: input.effort ?? null,
		prep_minutes: input.prep_minutes ?? null,
		cook_minutes: input.cook_minutes ?? null,
		servings: input.servings ?? null,
		book_title: input.book_title ?? null,
		book_page: input.book_page ?? null,
		image: input.image ?? null
	};
}

async function insertUrls(db: Db, householdId: string, mealId: string, urls: string[]) {
	if (urls.length === 0) return;
	await db.insert(mealUrl).values(
		urls.map((url, i) => ({
			household_id: householdId,
			meal_id: mealId,
			url,
			url_normalized: normalizeUrl(url),
			sort_order: i
		}))
	);
}

const scoped = (householdId: string, id: string) =>
	and(eq(meal.id, id), eq(meal.household_id, householdId));

/** Creates a meal with its URLs and returns the new id. Duplicates are allowed. */
export function createMeal(db: Db, householdId: string, input: MealInput): Promise<string> {
	return db.transaction(async (tx) => {
		const [row] = await tx
			.insert(meal)
			.values({ household_id: householdId, ...mealColumns(input) })
			.returning({ id: meal.id });
		await insertUrls(tx, householdId, row.id, input.urls);
		return row.id;
	});
}

/** Replaces all fields and URLs. Returns false if the meal is not in the household. */
export function updateMeal(
	db: Db,
	householdId: string,
	id: string,
	input: MealInput
): Promise<boolean> {
	return db.transaction(async (tx) => {
		const updated = await tx
			.update(meal)
			.set(mealColumns(input))
			.where(scoped(householdId, id))
			.returning({ id: meal.id });
		if (updated.length === 0) return false;
		await tx
			.delete(mealUrl)
			.where(and(eq(mealUrl.meal_id, id), eq(mealUrl.household_id, householdId)));
		await insertUrls(tx, householdId, id, input.urls);
		return true;
	});
}

/**
 * Archives a meal and deletes its open requests in the same transaction. Returns false if the
 * meal is not in the household. Archiving an archived meal keeps its original archived_at.
 */
export function archiveMeal(db: Db, householdId: string, id: string, now: Date): Promise<boolean> {
	return db.transaction(async (tx) => {
		// assignRequest locks the request and then needs the meal; we lock them the other way round.
		await lockPlan(tx, householdId);
		const [found] = await tx
			.select({ archived_at: meal.archived_at })
			.from(meal)
			.where(scoped(householdId, id))
			.for('update');
		if (!found) return false;
		if (!found.archived_at) {
			await tx.update(meal).set({ archived_at: now }).where(scoped(householdId, id));
		}
		await tx
			.delete(requestedMeal)
			.where(and(eq(requestedMeal.meal_id, id), eq(requestedMeal.household_id, householdId)));
		return true;
	});
}

/** Un-archives a meal. Returns false if the meal is not in the household. */
export async function restoreMeal(db: Db, householdId: string, id: string): Promise<boolean> {
	const restored = await db
		.update(meal)
		.set({ archived_at: null })
		.where(scoped(householdId, id))
		.returning({ id: meal.id });
	return restored.length > 0;
}

/**
 * Sets the shared heart to the given state (idempotent). Returns the stored value, or undefined
 * if the meal is not in the household.
 */
export async function setLiked(
	db: Db,
	householdId: string,
	id: string,
	liked: boolean
): Promise<boolean | undefined> {
	const [row] = await db
		.update(meal)
		.set({ liked })
		.where(scoped(householdId, id))
		.returning({ liked: meal.liked });
	return row?.liked;
}

/** Flips the shared heart. Returns the new value, or undefined if the meal is not in the household. */
export async function toggleLike(
	db: Db,
	householdId: string,
	id: string
): Promise<boolean | undefined> {
	const [row] = await db
		.update(meal)
		.set({ liked: sql`not ${meal.liked}` })
		.where(scoped(householdId, id))
		.returning({ liked: meal.liked });
	return row?.liked;
}

/** A meal of the household with its URLs in order, archived or not. */
export async function getMeal(
	db: Db,
	householdId: string,
	id: string
): Promise<MealWithUrls | undefined> {
	const [row] = await db.select().from(meal).where(scoped(householdId, id));
	if (!row) return undefined;
	const urls = await db
		.select({ id: mealUrl.id, url: mealUrl.url, sort_order: mealUrl.sort_order })
		.from(mealUrl)
		.where(and(eq(mealUrl.meal_id, id), eq(mealUrl.household_id, householdId)))
		.orderBy(asc(mealUrl.sort_order), asc(mealUrl.id));
	return { ...row, urls };
}

export type ListMealsOptions = {
	/** true: only archived meals (the "Archiv" view); default: only active meals. */
	archived?: boolean;
	/** Name filter, matched against the folded name (substring, then fuzzy). */
	query?: string;
};

export function listMeals(
	db: Db,
	householdId: string,
	{ archived = false, query }: ListMealsOptions = {}
): Promise<MealListItem[]> {
	const needle = query ? normalizeName(query) : '';
	const substring = needle ? contains(meal.name_normalized, needle, 'like') : undefined;
	return db
		.select(mealListColumns)
		.from(meal)
		.where(
			and(
				eq(meal.household_id, householdId),
				archived ? isNotNull(meal.archived_at) : isNull(meal.archived_at),
				substring ? or(substring, fuzzyName(needle)) : undefined
			)
		)
		.orderBy(
			...(substring ? [substringFirst(substring)] : []),
			asc(meal.name_normalized),
			asc(meal.id)
		);
}

/** Meals of the household (archived or not) whose normalized name equals the given name's. */
export function findByNormalizedName(
	db: Db,
	householdId: string,
	name: string
): Promise<DuplicateMeal[]> {
	return db
		.select({ id: meal.id, name: meal.name, archived_at: meal.archived_at })
		.from(meal)
		.where(and(eq(meal.household_id, householdId), eq(meal.name_normalized, normalizeName(name))))
		.orderBy(asc(meal.created_at), asc(meal.id));
}
