// Meal search: text, tag include/exclude, max total time, effort and liked. Every query is scoped
// to the household and never returns archived meals.
import { and, asc, eq, inArray, isNull, or, sql, type SQL } from 'drizzle-orm';
import { normalizeName } from '#lib/normalize.ts';
import type { SearchFilters } from '#lib/search-filters.ts';
import type { ReadDb } from './db/write';
import { meal, tag } from './db/schema';
import { mealListColumns, type MealListItem } from './meals';
import { contains, fuzzyName, substringFirst } from './name-match';

/** Cap of the search page, which has no pagination. */
export const SEARCH_LIMIT = 200;

/** Tag ids that belong to the household; others (stale or foreign) are ignored. */
export async function ownTagIds(db: ReadDb, householdId: string, ids: string[]): Promise<string[]> {
	if (ids.length === 0) return [];
	const rows = await db
		.select({ id: tag.id })
		.from(tag)
		.where(and(eq(tag.household_id, householdId), inArray(tag.id, ids)));
	return rows.map((row) => row.id);
}

const hasTag = (householdId: string, tagId: string) =>
	sql`exists (select 1 from meal_tag mt where mt.meal_id = ${meal.id} and mt.tag_id = ${tagId} and mt.household_id = ${householdId})`;

/**
 * Text search matches the name (folded substring, or fuzzy via pg_trgm) and the notes; substring
 * hits come before fuzzy-only hits, each ordered by folded name. `limit` null returns every match.
 */
export async function searchMeals(
	db: ReadDb,
	householdId: string,
	filters: SearchFilters,
	limit: number | null = SEARCH_LIMIT
): Promise<MealListItem[]> {
	const inc = await ownTagIds(db, householdId, filters.inc);
	const exc = await ownTagIds(db, householdId, filters.exc);

	const conditions: (SQL | undefined)[] = [
		eq(meal.household_id, householdId),
		isNull(meal.archived_at)
	];

	const q = filters.q.trim();
	let substring: SQL | undefined;
	if (q) {
		const folded = normalizeName(q);
		substring = or(
			contains(meal.name, q, 'ilike'),
			contains(meal.name_normalized, folded, 'like'),
			contains(meal.notes, q, 'ilike')
		)!;
		conditions.push(or(substring, fuzzyName(folded)));
	}
	for (const id of inc) conditions.push(hasTag(householdId, id));
	for (const id of exc) conditions.push(sql`not ${hasTag(householdId, id)}`);
	if (filters.maxMinutes) {
		// Meals without any time are excluded only here, because we can't tell how long they take.
		conditions.push(
			sql`(${meal.prep_minutes} is not null or ${meal.cook_minutes} is not null) and coalesce(${meal.prep_minutes}, 0) + coalesce(${meal.cook_minutes}, 0) <= ${filters.maxMinutes}`
		);
	}
	if (filters.effort) conditions.push(sql`${meal.effort} <= ${filters.effort}`);
	if (filters.liked) conditions.push(eq(meal.liked, true));

	const matches = db
		.select(mealListColumns)
		.from(meal)
		.where(and(...conditions))
		.orderBy(
			...(substring ? [substringFirst(substring)] : []),
			asc(meal.name_normalized),
			asc(meal.id)
		)
		.$dynamic();
	return limit === null ? matches : matches.limit(limit);
}
