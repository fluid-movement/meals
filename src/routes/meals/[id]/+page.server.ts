import { error, fail } from '@sveltejs/kit';
import { getDb } from '#lib/server/app.ts';
import { householdIdOf } from '#lib/server/household.ts';
import { archiveMeal, getMeal, restoreMeal } from '#lib/server/meals.ts';
import { toggleLikeAction } from '#lib/server/like-action.ts';
import { requestAction } from '#lib/server/requests-actions.ts';
import { mealHistory } from '#lib/server/history.ts';
import { de } from '#lib/i18n/de.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const db = getDb();
	const householdId = householdIdOf(locals);
	const meal = await getMeal(db, householdId, params.id);
	if (!meal) error(404, de.meals.notFound);
	const history = await mealHistory(db, householdId, meal.id, locals.today);
	return { meal, history, today: locals.today };
};

export const actions: Actions = {
	toggleLike: toggleLikeAction,
	request: requestAction,
	archive: async ({ locals, params }) => {
		if (!(await archiveMeal(getDb(), householdIdOf(locals), params.id, new Date()))) {
			return fail(404, { error: de.meals.notFound });
		}
		return { archived: params.id };
	},
	restore: async ({ locals, params }) => {
		if (!(await restoreMeal(getDb(), householdIdOf(locals), params.id))) {
			return fail(404, { error: de.meals.notFound });
		}
		return { restored: params.id };
	}
};
