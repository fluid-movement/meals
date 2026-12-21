import { error, fail, redirect } from '@sveltejs/kit';
import { getDb } from '#lib/server/app.ts';
import { householdIdOf } from '#lib/server/household.ts';
import { mealToFormValues, readMealForm, validateMealForm } from '#lib/server/meal-form.ts';
import { getMeal, updateMeal } from '#lib/server/meals.ts';
import { de } from '#lib/i18n/de.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const meal = getMeal(getDb(), householdIdOf(locals), params.id);
	if (!meal) error(404, de.meals.notFound);
	return { id: meal.id, name: meal.name, values: mealToFormValues(meal) };
};

export const actions: Actions = {
	default: async ({ locals, params, request }) => {
		const values = readMealForm(await request.formData());
		const result = validateMealForm(values);
		if (!result.ok) return fail(400, { values, errors: result.errors });
		if (!updateMeal(getDb(), householdIdOf(locals), params.id, result.data)) {
			error(404, de.meals.notFound);
		}
		redirect(303, `/meals/${params.id}`);
	}
};
