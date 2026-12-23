import { fail } from '@sveltejs/kit';
import { getDb } from '#lib/server/app.ts';
import { formText } from '#lib/server/form.ts';
import { householdIdOf } from '#lib/server/household.ts';
import { archiveMeal, restoreMeal } from '#lib/server/meals.ts';
import { toggleLikeAction } from '#lib/server/like-action.ts';
import { listCooks } from '#lib/server/plan.ts';
import { planActions } from '#lib/server/plan-actions.ts';
import { requestAction } from '#lib/server/requests-actions.ts';
import { listMeals, ownFilters, SEARCH_LIMIT } from '#lib/server/search.ts';
import { listCategories, listTags } from '#lib/server/tags.ts';
import { de } from '#lib/i18n/de.ts';
import { parseSearchFilters } from '#lib/search-filters.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const db = getDb();
	const householdId = householdIdOf(locals);
	const filters = await ownFilters(db, householdId, parseSearchFilters(url.searchParams));
	return {
		today: locals.today,
		filters,
		meals: await listMeals(db, householdId, filters),
		limit: SEARCH_LIMIT,
		tags: (await listTags(db, householdId)).map(({ id, name, category_id }) => ({
			id,
			name,
			category_id
		})),
		categories: (await listCategories(db, householdId)).map(({ id, name }) => ({ id, name })),
		cooks: await listCooks(db, householdId)
	};
};

export const actions: Actions = {
	toggleLike: toggleLikeAction,
	request: requestAction,
	plan: planActions.plan,
	archive: async ({ locals, request }) => {
		const id = formText(await request.formData(), 'id');
		if (!(await archiveMeal(getDb(), householdIdOf(locals), id, new Date()))) {
			return fail(404, { error: de.meals.notFound });
		}
		return { archived: id };
	},
	restore: async ({ locals, request }) => {
		const id = formText(await request.formData(), 'id');
		if (!(await restoreMeal(getDb(), householdIdOf(locals), id))) {
			return fail(404, { error: de.meals.notFound });
		}
		return { restored: id };
	}
};
