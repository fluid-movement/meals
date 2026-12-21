// Pure stats helpers over eaten items (planned items dated today or earlier). Stats are computed
// on read and never stored. `today` is always injected.
import { daysBetween } from './date';

export type EatenItem = { mealId: string; name: string; date: string };
export type MealTagRef = {
	mealId: string;
	tagId: string;
	tagName: string;
	categoryId: string | null;
	categoryName: string | null;
};

export const FORGOTTEN_DAYS = 90;
export const TOP_LIMIT = 5;

/** A window of N days ends today and includes it; null means all time. Future dates never count. */
function inWindow(date: string, today: string, windowDays: number | null): boolean {
	const age = daysBetween(date, today);
	return age >= 0 && (windowDays === null || age < windowDays);
}

export type MostEaten = { mealId: string; name: string; count: number };

export function mostEaten(
	items: EatenItem[],
	today: string,
	windowDays: number | null,
	limit = TOP_LIMIT
): MostEaten[] {
	const counts = new Map<string, MostEaten>();
	for (const item of items) {
		if (!inWindow(item.date, today, windowDays)) continue;
		const entry = counts.get(item.mealId) ?? { mealId: item.mealId, name: item.name, count: 0 };
		entry.count += 1;
		counts.set(item.mealId, entry);
	}
	return [...counts.values()]
		.sort(
			(a, b) =>
				b.count - a.count || a.name.localeCompare(b.name, 'de') || (a.mealId < b.mealId ? -1 : 1)
		)
		.slice(0, limit);
}

export type VarietyScore = { distinct: number; total: number; score: number | null };

/** Distinct meals / eaten items within the window; score is null when nothing was eaten. */
export function varietyScore(items: EatenItem[], today: string, windowDays: number): VarietyScore {
	const inside = items.filter((i) => inWindow(i.date, today, windowDays));
	const distinct = new Set(inside.map((i) => i.mealId)).size;
	return {
		distinct,
		total: inside.length,
		score: inside.length === 0 ? null : distinct / inside.length
	};
}

export type TagGroup = {
	categoryId: string | null;
	categoryName: string | null;
	total: number;
	tags: { tagId: string; name: string; count: number }[];
};

/**
 * Eaten items in the window counted per tag (an item counts once for each of its meal's tags),
 * grouped by tag category. Uncategorised tags form one group with a null category, listed last.
 */
export function tagBreakdown(
	items: EatenItem[],
	mealTags: MealTagRef[],
	today: string,
	windowDays: number,
	tagLimit = 6
): TagGroup[] {
	const eatenPerMeal = new Map<string, number>();
	for (const item of items) {
		if (inWindow(item.date, today, windowDays)) {
			eatenPerMeal.set(item.mealId, (eatenPerMeal.get(item.mealId) ?? 0) + 1);
		}
	}
	const groups = new Map<string | null, TagGroup>();
	const perTag = new Map<string, { group: TagGroup; name: string; count: number; tagId: string }>();
	for (const mt of mealTags) {
		const eaten = eatenPerMeal.get(mt.mealId);
		if (!eaten) continue;
		let group = groups.get(mt.categoryId);
		if (!group) {
			group = { categoryId: mt.categoryId, categoryName: mt.categoryName, total: 0, tags: [] };
			groups.set(mt.categoryId, group);
		}
		let entry = perTag.get(mt.tagId);
		if (!entry) {
			entry = { group, name: mt.tagName, count: 0, tagId: mt.tagId };
			perTag.set(mt.tagId, entry);
		}
		entry.count += eaten;
		group.total += eaten;
	}
	for (const entry of perTag.values()) {
		entry.group.tags.push({ tagId: entry.tagId, name: entry.name, count: entry.count });
	}
	for (const group of groups.values()) {
		group.tags.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'de'));
		group.tags = group.tags.slice(0, tagLimit);
	}
	return [...groups.values()].sort((a, b) => {
		if ((a.categoryId === null) !== (b.categoryId === null)) return a.categoryId === null ? 1 : -1;
		return b.total - a.total || (a.categoryName ?? '').localeCompare(b.categoryName ?? '', 'de');
	});
}

export type LibraryMeal = {
	id: string;
	name: string;
	liked: boolean;
	archived: boolean;
	image: string | null;
};

export type ForgottenFavourite = {
	id: string;
	name: string;
	image: string | null;
	lastEaten: string | null;
};

/** Liked, non-archived meals last eaten 90+ days ago or never. Never-eaten first, then oldest. */
export function forgottenFavourites(
	meals: LibraryMeal[],
	lastEatenByMeal: ReadonlyMap<string, string>,
	today: string,
	days = FORGOTTEN_DAYS
): ForgottenFavourite[] {
	const result: ForgottenFavourite[] = [];
	for (const m of meals) {
		if (!m.liked || m.archived) continue;
		const last = lastEatenByMeal.get(m.id) ?? null;
		if (last !== null && daysBetween(last, today) < days) continue;
		result.push({ id: m.id, name: m.name, image: m.image, lastEaten: last });
	}
	return result.sort((a, b) => {
		if (a.lastEaten === b.lastEaten) return a.name.localeCompare(b.name, 'de');
		if (a.lastEaten === null) return -1;
		if (b.lastEaten === null) return 1;
		return a.lastEaten < b.lastEaten ? -1 : 1;
	});
}

export type LibraryCounts = { active: number; neverEaten: number; liked: number };

/** Archived meals are not counted. */
export function libraryCounts(
	meals: LibraryMeal[],
	lastEatenByMeal: ReadonlyMap<string, string>
): LibraryCounts {
	const active = meals.filter((m) => !m.archived);
	return {
		active: active.length,
		neverEaten: active.filter((m) => !lastEatenByMeal.has(m.id)).length,
		liked: active.filter((m) => m.liked).length
	};
}
