// Saving the meal form: the meal and its picked tags in one transaction, so a failure leaves
// neither, and no picked tag is deleted or merged while we link it.
import type { MealInput } from '#lib/meal-schema.ts';
import { getBook } from './books';
import { householdWrite, type ReadDb } from './db/write';
import type { PickedTag } from './meal-form';
import { createMeal, updateMeal } from './meals';
import { applyPickedTags } from './tags';

export type SaveMealResult =
	{ ok: true; id: string } | { ok: false; reason: 'not_found' | 'book_not_found' };

/**
 * Creates (`id` null) or replaces a meal and its tags. Refused, and nothing is stored, if the meal
 * to update or the chosen cookbook is not in the household.
 */
export function saveMeal(
	db: ReadDb,
	householdId: string,
	id: string | null,
	input: MealInput,
	picked: PickedTag[]
): Promise<SaveMealResult> {
	return householdWrite(db, householdId, async (tx) => {
		if (input.book_id && !(await getBook(tx, householdId, input.book_id))) {
			return { ok: false, reason: 'book_not_found' };
		}
		let mealId = id;
		if (mealId === null) mealId = await createMeal(tx, householdId, input);
		else if (!(await updateMeal(tx, householdId, mealId, input))) {
			return { ok: false, reason: 'not_found' };
		}
		await applyPickedTags(tx, householdId, mealId, picked);
		return { ok: true, id: mealId };
	});
}
