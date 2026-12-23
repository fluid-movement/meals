// The one query builder for lists of meals: the library, its archive, the planner's picker, the
// suggestions and the meals of a source. Every query is scoped to the household.
import { and, asc, eq, inArray, isNotNull, isNull, sql, type SQL } from 'drizzle-orm';
import { foldWithoutDots, normalizeName } from '#lib/normalize.ts';
import { notesText } from '#lib/notes.ts';
import { emptyFilters, isFiltered, type SearchFilters } from '#lib/search-filters.ts';
import type { ReadDb } from './db/write';
import { book, meal, tag } from './db/schema';
import type { Meal } from './meals';

/** Cap of a search in the library, which has no pagination. */
export const SEARCH_LIMIT = 200;
/** Minimum word_similarity(query, name_normalized) for a similar name (one typo in a long word). */
const SIMILAR_THRESHOLD = 0.3;
/** A shorter text only matches as a substring: 2 or 3 letters are too few to be similar. */
const SIMILAR_MIN_LENGTH = 4;

const listColumns = {
	id: meal.id,
	name: meal.name,
	effort: meal.effort,
	book_title: book.title,
	archived_at: meal.archived_at,
	liked: meal.liked
};
export type MealListItem = Pick<Meal, Exclude<keyof typeof listColumns, 'book_title'>> & {
	book_title: string | null;
};

/** Where meals were saved from. */
export type MealSource = { book_id: string } | { website_id: string };

/** Tag ids that belong to the household. */
async function ownTagIds(db: ReadDb, householdId: string, ids: string[]): Promise<string[]> {
	if (ids.length === 0) return [];
	const rows = await db
		.select({ id: tag.id })
		.from(tag)
		.where(and(eq(tag.household_id, householdId), inArray(tag.id, ids)));
	return rows.map((row) => row.id);
}

/** The filters without foreign or stale tag ids, so no chip shows a filter that does nothing. */
export async function ownFilters(
	db: ReadDb,
	householdId: string,
	filters: SearchFilters
): Promise<SearchFilters> {
	return {
		...filters,
		inc: await ownTagIds(db, householdId, filters.inc),
		exc: await ownTagIds(db, householdId, filters.exc)
	};
}

const hasTag = (householdId: string, tagId: string) =>
	sql`exists (select 1 from meal_tag mt where mt.meal_id = ${meal.id} and mt.tag_id = ${tagId} and mt.household_id = ${householdId})`;

const isFrom = (householdId: string, source: MealSource) =>
	'book_id' in source
		? eq(meal.book_id, source.book_id)
		: sql`exists (select 1 from meal_url mu where mu.meal_id = ${meal.id} and mu.website_id = ${source.website_id} and mu.household_id = ${householdId})`;

/**
 * Meals by folded name: the active ones, or with `archived` only the archived ones. A text matches
 * the name or the notes, both folded, the notes also as typed without umlaut dots; meals that only
 * have a similar name come last. A search is
 * capped, a list without text and filters is not; `limit` null returns every match. With `source`
 * only the meals saved from it.
 */
export async function listMeals(
	db: ReadDb,
	householdId: string,
	filters: SearchFilters = emptyFilters,
	limit: number | null = isFiltered(filters) ? SEARCH_LIMIT : null,
	source?: MealSource
): Promise<MealListItem[]> {
	const { inc, exc } = await ownFilters(db, householdId, filters);
	const conditions: SQL[] = [
		eq(meal.household_id, householdId),
		filters.archived ? isNotNull(meal.archived_at) : isNull(meal.archived_at)
	];
	for (const id of inc) conditions.push(hasTag(householdId, id));
	for (const id of exc) conditions.push(sql`not ${hasTag(householdId, id)}`);
	if (filters.effort) conditions.push(sql`${meal.effort} <= ${filters.effort}`);
	if (filters.liked) conditions.push(eq(meal.liked, true));
	if (source) conditions.push(isFrom(householdId, source));
	const where = and(...conditions);
	const itsBook = and(eq(book.id, meal.book_id), eq(book.household_id, householdId));
	const order = [asc(meal.name_normalized), asc(meal.id)];

	const text = normalizeName(filters.q);
	if (!text) {
		const matches = db
			.select(listColumns)
			.from(meal)
			.leftJoin(book, itsBook)
			.where(where)
			.orderBy(...order)
			.$dynamic();
		return limit === null ? matches : matches.limit(limit);
	}

	// Notes are folded here and not in SQL, which does not know the folding rule.
	const named = sql<boolean>`strpos(${meal.name_normalized}, ${text}) > 0`;
	const similar =
		text.length < SIMILAR_MIN_LENGTH
			? sql<boolean>`false`
			: sql<boolean>`word_similarity(${text}, ${meal.name_normalized}) >= ${SIMILAR_THRESHOLD}`;
	const rows = await db
		.select({
			item: listColumns,
			named,
			similar,
			notes: sql<Meal['notes']>`case when ${named} then null else ${meal.notes} end`
		})
		.from(meal)
		.leftJoin(book, itsBook)
		.where(where)
		.orderBy(...order);
	const inNotes = (notes: Meal['notes']) => {
		const words = notesText(notes);
		return normalizeName(words).includes(text) || foldWithoutDots(words).includes(text);
	};
	const exact: MealListItem[] = [];
	const alike: MealListItem[] = [];
	for (const { item, named, similar, notes } of rows) {
		if (named || inNotes(notes)) exact.push(item);
		else if (similar) alike.push(item);
	}
	return [...exact, ...alike].slice(0, limit ?? undefined);
}
