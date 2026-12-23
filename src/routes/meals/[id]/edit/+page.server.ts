import { error, fail, redirect } from '@sveltejs/kit';
import { getDb } from '#lib/server/app.ts';
import { listBooks } from '#lib/server/books.ts';
import { householdIdOf } from '#lib/server/household.ts';
import {
	mealToFormValues,
	readMealForm,
	readPickedTags,
	validateMealForm,
	type MealFormErrors
} from '#lib/server/meal-form.ts';
import { saveMeal } from '#lib/server/meal-save.ts';
import { getMeal } from '#lib/server/meals.ts';
import { getMealTags, listCategories, listTags } from '#lib/server/tags.ts';
import { de } from '#lib/i18n/de.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const db = getDb();
	const householdId = householdIdOf(locals);
	const meal = await getMeal(db, householdId, params.id);
	if (!meal) error(404, de.meals.notFound);
	return {
		id: meal.id,
		name: meal.name,
		values: mealToFormValues(meal),
		picked: (await getMealTags(db, householdId, meal.id)).map((t) => ({
			id: t.id,
			name: t.name,
			category_id: t.category_id
		})),
		books: await listBooks(db, householdId),
		tags: await listTags(db, householdId),
		categories: await listCategories(db, householdId)
	};
};

export const actions: Actions = {
	default: async ({ locals, params, request }) => {
		const form = await request.formData();
		const values = readMealForm(form);
		const picked = readPickedTags(form);
		const result = validateMealForm(values, picked);
		if (!result.ok) return fail(400, { values, picked, errors: result.errors });
		const db = getDb();
		const householdId = householdIdOf(locals);
		const saved = await saveMeal(db, householdId, params.id, result.data, picked);
		if (!saved.ok) {
			if (saved.reason === 'not_found') return fail(404, { error: de.meals.notFound });
			const errors: MealFormErrors = { book_id: de.meals.errors.bookGone };
			return fail(400, { values, picked, errors });
		}
		redirect(303, `/meals/${params.id}`);
	}
};
