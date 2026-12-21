import { error, redirect } from '@sveltejs/kit';
import { getDb } from '#lib/server/app.ts';
import { householdIdOf } from '#lib/server/household.ts';
import { archiveMeal, getMeal, restoreMeal } from '#lib/server/meals.ts';
import { de } from '#lib/i18n/de.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const meal = getMeal(getDb(), householdIdOf(locals), params.id);
	if (!meal) error(404, de.meals.notFound);
	return { meal };
};

export const actions: Actions = {
	archive: ({ locals, params }) => {
		if (!archiveMeal(getDb(), householdIdOf(locals), params.id, new Date())) {
			error(404, de.meals.notFound);
		}
		redirect(303, `/meals/${params.id}`);
	},
	restore: ({ locals, params }) => {
		if (!restoreMeal(getDb(), householdIdOf(locals), params.id)) error(404, de.meals.notFound);
		redirect(303, `/meals/${params.id}`);
	}
};
