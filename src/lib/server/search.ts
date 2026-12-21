// Meal search: text, tag include/exclude, max total time, effort and liked. Every query is scoped
// to the household and never returns archived meals.
import { and, asc, eq, inArray, isNull, sql, type SQL } from 'drizzle-orm';
import { normalizeName } from '#lib/normalize.ts';
import type { SearchFilters } from '#lib/search-filters.ts';
import type { Db } from './db/index';
import { meal, tag } from './db/schema';
import type { MealListItem } from './meals';

export const SEARCH_LIMIT = 200;

/** Escapes LIKE wildcards so user input matches literally (used with ESCAPE '\'). */
const escapeLike = (value: string) => value.replace(/[\\%_]/g, (ch) => `\\${ch}`);

/** Tag ids that belong to the household; others (stale or foreign) are ignored. */
export function ownTagIds(db: Db, householdId: string, ids: string[]): string[] {
	if (ids.length === 0) return [];
	return db
		.select({ id: tag.id })
		.from(tag)
		.where(and(eq(tag.household_id, householdId), inArray(tag.id, ids)))
		.all()
		.map((row) => row.id);
}

const hasTag = (householdId: string, tagId: string) =>
	sql`exists (select 1 from meal_tag mt where mt.meal_id = ${meal.id} and mt.tag_id = ${tagId} and mt.household_id = ${householdId})`;

export function searchMeals(db: Db, householdId: string, filters: SearchFilters): MealListItem[] {
	const inc = ownTagIds(db, householdId, filters.inc);
	const exc = ownTagIds(db, householdId, filters.exc);

	const conditions: (SQL | undefined)[] = [
		eq(meal.household_id, householdId),
		isNull(meal.archived_at)
	];

	const q = filters.q.trim();
	if (q) {
		const raw = `%${escapeLike(q)}%`;
		const folded = `%${escapeLike(normalizeName(q))}%`;
		conditions.push(
			sql`(${meal.name} like ${raw} escape '\\' or ${meal.name_normalized} like ${folded} escape '\\' or ${meal.notes} like ${raw} escape '\\')`
		);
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
		.where(and(...conditions))
		.orderBy(asc(meal.name_normalized))
		.limit(SEARCH_LIMIT)
		.all();
}
