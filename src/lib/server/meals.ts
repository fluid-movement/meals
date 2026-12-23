// Meal data access. Every function takes (db, householdId, ...): householdId always comes from
// locals, and every query and write is scoped to it.
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { MEAL_FIELDS, type MealInput } from '#lib/meal-schema.ts';
import { hostOf, normalizeName, normalizeUrl } from '#lib/normalize.ts';
import type { Db } from './db/index';
import { book, meal, mealUrl, requestedMeal } from './db/schema';
import { householdWrite, type ReadDb } from './db/write';
import { websiteIds } from './websites';

export type Meal = typeof meal.$inferSelect;
export type MealUrl = Pick<typeof mealUrl.$inferSelect, 'id' | 'url' | 'sort_order'>;
export type MealWithUrls = Meal & {
	urls: MealUrl[];
	book: { id: string; title: string } | null;
};
/** What only a backup or an import sets, besides the fields of the form. */
export type StoredMealState = Partial<
	Pick<Meal, 'external_id' | 'liked' | 'archived_at' | 'created_at'>
>;

type MealFieldColumns = Pick<Meal, (typeof MEAL_FIELDS)[number]>;

/** The columns of a meal's own fields; a field that is not given becomes NULL. */
function mealColumns(input: MealInput) {
	const fields = Object.fromEntries(MEAL_FIELDS.map((field) => [field, input[field] ?? null]));
	return {
		name: input.name,
		name_normalized: normalizeName(input.name),
		book_id: input.book_id ?? null,
		...(fields as MealFieldColumns)
	};
}

/** The only place that writes links, so every link gets its website. */
async function insertUrls(tx: Db, householdId: string, mealId: string, urls: string[]) {
	if (urls.length === 0) return;
	const links = urls.map((url) => {
		const url_normalized = normalizeUrl(url);
		return { url, url_normalized, host: hostOf(url_normalized) };
	});
	const websites = await websiteIds(
		tx,
		householdId,
		links.flatMap(({ host }) => host ?? [])
	);
	await tx.insert(mealUrl).values(
		links.map(({ url, url_normalized, host }, i) => ({
			household_id: householdId,
			meal_id: mealId,
			url,
			url_normalized,
			website_id: host && websites.get(host),
			sort_order: i
		}))
	);
}

const scoped = (householdId: string, id: string) =>
	and(eq(meal.id, id), eq(meal.household_id, householdId));

/**
 * Creates a meal with its URLs and returns the new id. Duplicates are allowed. The caller has
 * checked that the book is one of the household.
 */
export function createMeal(
	db: ReadDb,
	householdId: string,
	input: MealInput,
	state: StoredMealState = {}
): Promise<string> {
	return householdWrite(db, householdId, async (tx) => {
		const [row] = await tx
			.insert(meal)
			.values({ household_id: householdId, ...mealColumns(input), ...state })
			.returning({ id: meal.id });
		await insertUrls(tx, householdId, row.id, input.urls);
		return row.id;
	});
}

/**
 * Replaces all fields and URLs, and the import ID if one is given. Returns false if the meal is not
 * in the household.
 */
export function updateMeal(
	db: ReadDb,
	householdId: string,
	id: string,
	input: MealInput,
	externalId?: string
): Promise<boolean> {
	return householdWrite(db, householdId, async (tx) => {
		const updated = await tx
			.update(meal)
			.set({ ...mealColumns(input), external_id: externalId })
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
export function archiveMeal(
	db: ReadDb,
	householdId: string,
	id: string,
	now: Date
): Promise<boolean> {
	return householdWrite(db, householdId, async (tx) => {
		const [found] = await tx
			.select({ archived_at: meal.archived_at })
			.from(meal)
			.where(scoped(householdId, id));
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
export function restoreMeal(db: ReadDb, householdId: string, id: string): Promise<boolean> {
	return householdWrite(db, householdId, async (tx) => {
		const restored = await tx
			.update(meal)
			.set({ archived_at: null })
			.where(scoped(householdId, id))
			.returning({ id: meal.id });
		return restored.length > 0;
	});
}

/**
 * Sets the shared heart to the given state (idempotent). Returns the stored value, or undefined
 * if the meal is not in the household.
 */
export function setLiked(
	db: ReadDb,
	householdId: string,
	id: string,
	liked: boolean
): Promise<boolean | undefined> {
	return householdWrite(db, householdId, async (tx) => {
		const [row] = await tx
			.update(meal)
			.set({ liked })
			.where(scoped(householdId, id))
			.returning({ liked: meal.liked });
		return row?.liked;
	});
}

/** A meal of the household with its cookbook and its URLs in order, archived or not. */
export async function getMeal(
	db: ReadDb,
	householdId: string,
	id: string
): Promise<MealWithUrls | undefined> {
	const [row] = await db
		.select({ meal, book: { id: book.id, title: book.title } })
		.from(meal)
		.leftJoin(book, and(eq(book.id, meal.book_id), eq(book.household_id, householdId)))
		.where(scoped(householdId, id));
	if (!row) return undefined;
	const urls = await db
		.select({ id: mealUrl.id, url: mealUrl.url, sort_order: mealUrl.sort_order })
		.from(mealUrl)
		.where(and(eq(mealUrl.meal_id, id), eq(mealUrl.household_id, householdId)))
		.orderBy(asc(mealUrl.sort_order), asc(mealUrl.id));
	return { ...row.meal, book: row.book, urls };
}

/** Of several meals that could be meant: active before archived, then the oldest. */
export const bestMatchFirst = [
	sql`${meal.archived_at} is not null`,
	asc(meal.created_at),
	asc(meal.id)
];

/**
 * The household's meals with one of the names (folded), archived ones too. The first one with a
 * name is "the same meal" for the import; the new-meal form warns about all of them.
 */
export function findSameName(db: ReadDb, householdId: string, names: string[]): Promise<Meal[]> {
	return db
		.select()
		.from(meal)
		.where(
			and(
				eq(meal.household_id, householdId),
				inArray(meal.name_normalized, names.map(normalizeName))
			)
		)
		.orderBy(...bestMatchFirst);
}
