// Meal data access. Every function takes (db, householdId, ...): householdId always comes from
// locals, and every query and write is scoped to it.
import { and, asc, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import type { MealInput } from '#lib/meal-schema.ts';
import { normalizeName, normalizeUrl } from '#lib/normalize.ts';
import type { Db } from './db/index';
import { meal, mealUrl, requestedMeal } from './db/schema';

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

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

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

function insertUrls(tx: Tx, householdId: string, mealId: string, urls: string[]) {
	if (urls.length === 0) return;
	tx.insert(mealUrl)
		.values(
			urls.map((url, i) => ({
				household_id: householdId,
				meal_id: mealId,
				url,
				url_normalized: normalizeUrl(url),
				sort_order: i
			}))
		)
		.run();
}

const scoped = (householdId: string, id: string) =>
	and(eq(meal.id, id), eq(meal.household_id, householdId));

/** Creates a meal with its URLs and returns the new id. Duplicates are allowed. */
export function createMeal(db: Db, householdId: string, input: MealInput): string {
	return db.transaction((tx) => {
		const [row] = tx
			.insert(meal)
			.values({ household_id: householdId, ...mealColumns(input) })
			.returning({ id: meal.id })
			.all();
		insertUrls(tx, householdId, row.id, input.urls);
		return row.id;
	});
}

/** Replaces all fields and URLs. Returns false if the meal is not in the household. */
export function updateMeal(db: Db, householdId: string, id: string, input: MealInput): boolean {
	return db.transaction((tx) => {
		const updated = tx
			.update(meal)
			.set(mealColumns(input))
			.where(scoped(householdId, id))
			.returning({ id: meal.id })
			.all();
		if (updated.length === 0) return false;
		tx.delete(mealUrl)
			.where(and(eq(mealUrl.meal_id, id), eq(mealUrl.household_id, householdId)))
			.run();
		insertUrls(tx, householdId, id, input.urls);
		return true;
	});
}

/**
 * Archives a meal and deletes its open requests in the same transaction. Returns false if the
 * meal is not in the household. Archiving an archived meal keeps its original archived_at.
 */
export function archiveMeal(db: Db, householdId: string, id: string, now: Date): boolean {
	return db.transaction((tx) => {
		const found = tx
			.select({ archived_at: meal.archived_at })
			.from(meal)
			.where(scoped(householdId, id))
			.get();
		if (!found) return false;
		if (!found.archived_at) {
			tx.update(meal).set({ archived_at: now }).where(scoped(householdId, id)).run();
		}
		tx.delete(requestedMeal)
			.where(and(eq(requestedMeal.meal_id, id), eq(requestedMeal.household_id, householdId)))
			.run();
		return true;
	});
}

/** Un-archives a meal. Returns false if the meal is not in the household. */
export function restoreMeal(db: Db, householdId: string, id: string): boolean {
	const restored = db
		.update(meal)
		.set({ archived_at: null })
		.where(scoped(householdId, id))
		.returning({ id: meal.id })
		.all();
	return restored.length > 0;
}

/** Flips the shared heart. Returns the new value, or undefined if the meal is not in the household. */
export function toggleLike(db: Db, householdId: string, id: string): boolean | undefined {
	const [row] = db
		.update(meal)
		.set({ liked: sql`not ${meal.liked}` })
		.where(scoped(householdId, id))
		.returning({ liked: meal.liked })
		.all();
	return row?.liked;
}

/** A meal of the household with its URLs in order, archived or not. */
export function getMeal(db: Db, householdId: string, id: string): MealWithUrls | undefined {
	const row = db.select().from(meal).where(scoped(householdId, id)).get();
	if (!row) return undefined;
	const urls = db
		.select({ id: mealUrl.id, url: mealUrl.url, sort_order: mealUrl.sort_order })
		.from(mealUrl)
		.where(and(eq(mealUrl.meal_id, id), eq(mealUrl.household_id, householdId)))
		.orderBy(asc(mealUrl.sort_order))
		.all();
	return { ...row, urls };
}

/** Escapes LIKE wildcards so user input matches literally (used with ESCAPE '\'). */
function escapeLike(value: string): string {
	return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export type ListMealsOptions = {
	/** true: only archived meals (the "Archiv" view); default: only active meals. */
	archived?: boolean;
	/** Name filter, matched against the normalized name. */
	query?: string;
};

export function listMeals(
	db: Db,
	householdId: string,
	{ archived = false, query }: ListMealsOptions = {}
): MealListItem[] {
	const needle = query ? normalizeName(query) : '';
	return db
		.select({
			id: meal.id,
			name: meal.name,
			image: meal.image,
			effort: meal.effort,
			prep_minutes: meal.prep_minutes,
			cook_minutes: meal.cook_minutes,
			book_title: meal.book_title,
			archived_at: meal.archived_at,
			liked: meal.liked
		})
		.from(meal)
		.where(
			and(
				eq(meal.household_id, householdId),
				archived ? isNotNull(meal.archived_at) : isNull(meal.archived_at),
				needle
					? sql`${meal.name_normalized} like ${`%${escapeLike(needle)}%`} escape '\\'`
					: undefined
			)
		)
		.orderBy(asc(meal.name_normalized))
		.all();
}

/** Meals of the household (archived or not) whose normalized name equals the given name's. */
export function findByNormalizedName(db: Db, householdId: string, name: string): DuplicateMeal[] {
	return db
		.select({ id: meal.id, name: meal.name, archived_at: meal.archived_at })
		.from(meal)
		.where(and(eq(meal.household_id, householdId), eq(meal.name_normalized, normalizeName(name))))
		.orderBy(asc(meal.created_at))
		.all();
}
