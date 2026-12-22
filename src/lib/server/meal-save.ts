// Saving the meal form: the meal and its picked tags in one transaction, so a failure leaves
// neither, and no picked tag is deleted or merged while we link it.
import type { MealInput } from '#lib/meal-schema.ts';
import { householdWrite, type ReadDb } from './db/write';
import type { PickedTag } from './meal-form';
import { createMeal, updateMeal } from './meals';
import { applyPickedTags } from './tags';

/**
 * Creates (`id` null) or replaces a meal and its tags. Returns the meal's id, or null if the meal
 * to update is not in the household.
 */
export function saveMeal(
	db: ReadDb,
	householdId: string,
	id: string | null,
	input: MealInput,
	picked: PickedTag[]
): Promise<string | null> {
	return householdWrite(db, householdId, async (tx) => {
		let mealId = id;
		if (mealId === null) mealId = await createMeal(tx, householdId, input);
		else if (!(await updateMeal(tx, householdId, mealId, input))) return null;
		await applyPickedTags(tx, householdId, mealId, picked);
		return mealId;
	});
}
