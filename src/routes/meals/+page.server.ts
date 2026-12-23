import { fail } from '@sveltejs/kit';
import { getDb } from '#lib/server/app.ts';
import { formText } from '#lib/server/form.ts';
import { householdIdOf } from '#lib/server/household.ts';
import { listMeals, restoreMeal } from '#lib/server/meals.ts';
import { toggleLikeAction } from '#lib/server/like-action.ts';
import { requestAction } from '#lib/server/requests-actions.ts';
import { de } from '#lib/i18n/de.ts';
import { withoutNul } from '#lib/search-filters.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const archived = url.searchParams.get('archived') === '1';
	const query = withoutNul(url.searchParams.get('q') ?? '').trim();
	const meals = await listMeals(getDb(), householdIdOf(locals), { archived, query });
	return { meals, archived, query };
};

export const actions: Actions = {
	toggleLike: toggleLikeAction,
	request: requestAction,
	restore: async ({ locals, request }) => {
		const id = formText(await request.formData(), 'id');
		if (!(await restoreMeal(getDb(), householdIdOf(locals), id))) {
			return fail(404, { error: de.meals.notFound });
		}
		return { restored: id };
	}
};
