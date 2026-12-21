// "Not had in a while" scoring, pure: today and the random source are always passed in.
//
// Weight = staleness x liked bonus.
//  - staleness: whole days since the meal was last eaten, capped at MAX_STALENESS_DAYS so one very
//    old meal can't swamp the list. A never-eaten meal counts as the cap (it ranks at the top).
//  - liked bonus: LIKED_BONUS times the weight for a meal that is liked.
// Meals eaten fewer than `excludeDays` days ago are left out entirely.
import { daysBetween } from './date.ts';

/** Meals eaten within this many days are not suggested. */
export const DEFAULT_EXCLUDE_DAYS = 14;
/** Staleness stops growing after this many days; never-eaten meals get exactly this. */
export const MAX_STALENESS_DAYS = 120;
/** Multiplier for liked meals. */
export const LIKED_BONUS = 1.5;

export type ScoreInput = { id: string; liked: boolean };
export type Weighted<T> = T & { weight: number };

/**
 * Scores meals, highest weight first (ties by id so the order is stable).
 * `lastEatenByMeal` maps meal id to its last eaten date (YYYY-MM-DD); absent = never eaten.
 */
export function scoreMeals<T extends ScoreInput>({
	meals,
	lastEatenByMeal,
	today,
	excludeDays = DEFAULT_EXCLUDE_DAYS
}: {
	meals: T[];
	lastEatenByMeal: ReadonlyMap<string, string>;
	today: string;
	excludeDays?: number;
}): Weighted<T>[] {
	const scored: Weighted<T>[] = [];
	for (const meal of meals) {
		const last = lastEatenByMeal.get(meal.id);
		let staleness = MAX_STALENESS_DAYS;
		if (last !== undefined) {
			const days = daysBetween(last, today);
			if (days < excludeDays) continue;
			staleness = Math.min(days, MAX_STALENESS_DAYS);
		}
		scored.push({ ...meal, weight: staleness * (meal.liked ? LIKED_BONUS : 1) });
	}
	return scored.sort((a, b) => b.weight - a.weight || a.id.localeCompare(b.id));
}

/**
 * Weighted random pick. `rng` returns a number in [0, 1) (Math.random in the app, seeded in tests).
 * Returns null for an empty list; items with a non-positive weight are never picked unless
 * nothing has weight, in which case the pick is uniform.
 */
export function pickWeighted<T extends { weight: number }>(list: T[], rng: () => number): T | null {
	if (list.length === 0) return null;
	const total = list.reduce((sum, item) => sum + Math.max(item.weight, 0), 0);
	if (total <= 0) return list[Math.min(Math.floor(rng() * list.length), list.length - 1)];
	let target = rng() * total;
	for (const item of list) {
		const w = Math.max(item.weight, 0);
		if (w === 0) continue;
		if (target < w) return item;
		target -= w;
	}
	return list[list.length - 1];
}
