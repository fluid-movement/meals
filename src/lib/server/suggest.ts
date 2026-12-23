// Suggestion loader: open requests first (oldest first), then "not had in a while" meals scored
// from the plan history. Archived meals and meals planned from today through today+7 are
// excluded everywhere. The filters are those of the library, without its archive.
import { and, eq, gte, lte } from 'drizzle-orm';
import { addDays } from '#lib/date.ts';
import { emptyFilters, type SearchFilters } from '#lib/search-filters.ts';
import { scoreMeals } from '#lib/suggest.ts';
import type { ReadDb } from './db/write';
import { plannedItem } from './db/schema';
import { lastEaten } from './history';
import { listRequests } from './requests';
import { listMeals } from './search';

/** Meals planned within this many days after today are not suggested again. */
export const PLANNED_AHEAD_DAYS = 7;

export type SuggestedMeal = { id: string; name: string; image: string | null; liked: boolean };
export type Suggestions = {
	requested: SuggestedMeal[];
	scored: (SuggestedMeal & { weight: number })[];
};

export async function loadSuggestions(
	db: ReadDb,
	householdId: string,
	today: string,
	filters: SearchFilters = emptyFilters
): Promise<Suggestions> {
	// Every match, not only the first 200: the whole library takes part.
	const candidates = await listMeals(db, householdId, { ...filters, archived: false }, null);
	const byId = new Map(candidates.map((m) => [m.id, m]));

	const planned = new Set(
		(
			await db
				.select({ meal_id: plannedItem.meal_id })
				.from(plannedItem)
				.where(
					and(
						eq(plannedItem.household_id, householdId),
						gte(plannedItem.date, today),
						lte(plannedItem.date, addDays(today, PLANNED_AHEAD_DAYS))
					)
				)
		).map((r) => r.meal_id)
	);

	const requested: SuggestedMeal[] = [];
	for (const r of await listRequests(db, householdId, today)) {
		if (planned.has(r.meal.id)) continue;
		const found = byId.get(r.meal.id);
		if (!found) continue;
		requested.push({
			id: r.meal.id,
			name: r.meal.name,
			image: r.meal.image,
			liked: found.liked
		});
	}
	const requestedIds = new Set(requested.map((r) => r.id));

	const pool = candidates
		.filter((m) => !planned.has(m.id) && !requestedIds.has(m.id))
		.map((m) => ({ id: m.id, name: m.name, image: m.image, liked: m.liked }));
	const scored = scoreMeals({
		meals: pool,
		lastEatenByMeal: await lastEaten(
			db,
			householdId,
			pool.map((m) => m.id),
			today
		),
		today
	});
	return { requested, scored };
}
