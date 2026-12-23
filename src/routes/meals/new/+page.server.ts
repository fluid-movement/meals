import { fail, redirect } from '@sveltejs/kit';
import { getDb } from '#lib/server/app.ts';
import { formText } from '#lib/server/form.ts';
import { householdIdOf } from '#lib/server/household.ts';
import {
	emptyMealForm,
	readMealForm,
	readPickedTags,
	validateMealForm,
	type MealFormErrors
} from '#lib/server/meal-form.ts';
import { saveMeal } from '#lib/server/meal-save.ts';
import { findByNormalizedName } from '#lib/server/meals.ts';
import { listCategories, listTags } from '#lib/server/tags.ts';
import type { Actions, PageServerLoad } from './$types';

// ?url= and ?name= prefill the form (share target, planner quick-create).
export const load: PageServerLoad = async ({ locals, url }) => {
	const db = getDb();
	const householdId = householdIdOf(locals);
	return {
		tags: await listTags(db, householdId),
		categories: await listCategories(db, householdId),
		values: emptyMealForm({
			name: url.searchParams.get('name'),
			url: url.searchParams.get('url')
		})
	};
};

export const actions: Actions = {
	default: async ({ locals, request }) => {
		const householdId = householdIdOf(locals);
		const form = await request.formData();
		const values = readMealForm(form);
		const picked = readPickedTags(form);
		const result = validateMealForm(values, picked);
		if (!result.ok) return fail(400, { values, picked, errors: result.errors, duplicates: [] });

		const db = getDb();
		// Duplicates are allowed, but only after the warning was shown ("trotzdem speichern").
		if (formText(form, 'force') !== '1') {
			const duplicates = (await findByNormalizedName(db, householdId, result.data.name)).map(
				(m) => ({
					id: m.id,
					name: m.name,
					archived: m.archived_at !== null
				})
			);
			const noErrors: MealFormErrors = {};
			if (duplicates.length > 0) return fail(409, { values, picked, errors: noErrors, duplicates });
		}

		const id = await saveMeal(db, householdId, null, result.data, picked);
		redirect(303, `/meals/${id}`);
	}
};
