import { error, fail, redirect } from '@sveltejs/kit';
import { getDb } from '#lib/server/app.ts';
import { householdIdOf } from '#lib/server/household.ts';
import {
	mealToFormValues,
	readMealForm,
	readPickedTags,
	validateMealForm
} from '#lib/server/meal-form.ts';
import { getMeal, updateMeal } from '#lib/server/meals.ts';
import { applyPickedTags, getMealTags, listCategories, listTags } from '#lib/server/tags.ts';
import { de } from '#lib/i18n/de.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const db = getDb();
	const householdId = householdIdOf(locals);
	const meal = getMeal(db, householdId, params.id);
	if (!meal) error(404, de.meals.notFound);
	return {
		id: meal.id,
		name: meal.name,
		values: mealToFormValues(meal),
		picked: getMealTags(db, householdId, meal.id).map((t) => ({
			id: t.id,
			name: t.name,
			category_id: t.category_id
		})),
		tags: listTags(db, householdId),
		categories: listCategories(db, householdId)
	};
};

export const actions: Actions = {
	default: async ({ locals, params, request }) => {
		const form = await request.formData();
		const values = readMealForm(form);
		const picked = readPickedTags(form);
		const result = validateMealForm(values);
		if (!result.ok) return fail(400, { values, picked, errors: result.errors });
		const db = getDb();
		const householdId = householdIdOf(locals);
		if (!updateMeal(db, householdId, params.id, result.data)) error(404, de.meals.notFound);
		applyPickedTags(db, householdId, params.id, picked);
		redirect(303, `/meals/${params.id}`);
	}
};
