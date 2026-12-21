import { fail, redirect } from '@sveltejs/kit';
import { getDb } from '#lib/server/app.ts';
import { householdIdOf } from '#lib/server/household.ts';
import {
	emptyMealForm,
	readMealForm,
	readPickedTags,
	validateMealForm
} from '#lib/server/meal-form.ts';
import { createMeal, findByNormalizedName } from '#lib/server/meals.ts';
import { applyPickedTags, listCategories, listTags } from '#lib/server/tags.ts';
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
		const result = validateMealForm(values);
		if (!result.ok) return fail(400, { values, picked, errors: result.errors, duplicates: [] });

		const db = getDb();
		// Duplicates are allowed, but only after the warning was shown ("trotzdem speichern").
		if (form.get('force') !== '1') {
			const duplicates = (await findByNormalizedName(db, householdId, result.data.name)).map(
				(m) => ({
					id: m.id,
					name: m.name,
					archived: m.archived_at !== null
				})
			);
			if (duplicates.length > 0) return fail(409, { values, picked, errors: {}, duplicates });
		}

		const id = await createMeal(db, householdId, result.data);
		await applyPickedTags(db, householdId, id, picked);
		redirect(303, `/meals/${id}`);
	}
};
