// Dashboard stats, computed on read from meals and planned items dated today or earlier.
// Nothing is stored. Archived meals count in past stats only. `today` is injected.
import { and, eq, lte } from 'drizzle-orm';
import {
	forgottenFavourites,
	libraryCounts,
	mostEaten,
	tagBreakdown,
	varietyScore,
	type EatenItem,
	type ForgottenFavourite,
	type LibraryCounts,
	type MostEaten,
	type TagGroup,
	type VarietyScore
} from '#lib/stats.ts';
import type { ReadDb } from './db/write';
import { meal, mealTag, plannedItem, tag, tagCategory } from './db/schema';
import { loadSuggestions, type SuggestedMeal } from './suggest';

export type Stats = {
	today: string;
	eatenTotal: number;
	mostEatenAllTime: MostEaten[];
	mostEaten30: MostEaten[];
	tagBreakdown90: TagGroup[];
	variety30: VarietyScore;
	variety90: VarietyScore;
	forgotten: ForgottenFavourite[];
	library: LibraryCounts;
	rediscover: SuggestedMeal[];
};

export async function loadStats(db: ReadDb, householdId: string, today: string): Promise<Stats> {
	const items: EatenItem[] = await db
		.select({ mealId: plannedItem.meal_id, name: meal.name, date: plannedItem.date })
		.from(plannedItem)
		.innerJoin(meal, eq(meal.id, plannedItem.meal_id))
		.where(
			and(
				eq(plannedItem.household_id, householdId),
				eq(meal.household_id, householdId),
				lte(plannedItem.date, today)
			)
		)
		.orderBy(plannedItem.date, plannedItem.id);

	const meals = (
		await db
			.select({
				id: meal.id,
				name: meal.name,
				liked: meal.liked,
				archived_at: meal.archived_at,
				image: meal.image
			})
			.from(meal)
			.where(eq(meal.household_id, householdId))
			.orderBy(meal.name_normalized, meal.id)
	).map((m) => ({
		id: m.id,
		name: m.name,
		liked: m.liked,
		archived: m.archived_at !== null,
		image: m.image
	}));

	const mealTags = await db
		.select({
			mealId: mealTag.meal_id,
			tagId: tag.id,
			tagName: tag.name,
			categoryId: tagCategory.id,
			categoryName: tagCategory.name
		})
		.from(mealTag)
		.innerJoin(tag, eq(tag.id, mealTag.tag_id))
		.leftJoin(tagCategory, eq(tagCategory.id, tag.category_id))
		.where(and(eq(mealTag.household_id, householdId), eq(tag.household_id, householdId)))
		.orderBy(mealTag.meal_id, tag.normalized, tag.id);

	const lastEaten = new Map<string, string>();
	for (const item of items) {
		const prev = lastEaten.get(item.mealId);
		if (prev === undefined || item.date > prev) lastEaten.set(item.mealId, item.date);
	}

	return {
		today,
		eatenTotal: items.length,
		mostEatenAllTime: mostEaten(items, today, null),
		mostEaten30: mostEaten(items, today, 30),
		tagBreakdown90: tagBreakdown(items, mealTags, today, 90),
		variety30: varietyScore(items, today, 30),
		variety90: varietyScore(items, today, 90),
		forgotten: forgottenFavourites(meals, lastEaten, today),
		library: libraryCounts(meals, lastEaten),
		rediscover: (await loadSuggestions(db, householdId, today)).scored.slice(0, 4)
	};
}
