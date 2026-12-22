// Saving the meal form: the meal and its picked tags in one transaction, so a failure leaves
// neither. The tag lock comes first, so no picked tag is deleted or merged while we link it.
import type { MealInput } from '#lib/meal-schema.ts';
import type { Db } from './db/index';
import { lockTags } from './locks';
import type { PickedTag } from './meal-form';
import { createMeal, updateMeal } from './meals';
import { applyPickedTags } from './tags';

/**
 * Creates (`id` null) or replaces a meal and its tags. Returns the meal's id, or null if the meal
 * to update is not in the household.
 */
export function saveMeal(
	db: Db,
	householdId: string,
	id: string | null,
	input: MealInput,
	picked: PickedTag[]
): Promise<string | null> {
	return db.transaction(async (tx) => {
		await lockTags(tx, householdId);
		let mealId = id;
		if (mealId === null) mealId = await createMeal(tx, householdId, input);
		else if (!(await updateMeal(tx, householdId, mealId, input))) return null;
		await applyPickedTags(tx, householdId, mealId, picked);
		return mealId;
	});
}
