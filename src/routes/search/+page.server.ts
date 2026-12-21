import { getDb } from '#lib/server/app.ts';
import { householdIdOf } from '#lib/server/household.ts';
import { toggleLikeAction } from '#lib/server/like-action.ts';
import { listCooks } from '#lib/server/plan.ts';
import { planActions } from '#lib/server/plan-actions.ts';
import { requestAction } from '#lib/server/requests-actions.ts';
import { ownTagIds, searchMeals, SEARCH_LIMIT } from '#lib/server/search.ts';
import { listCategories, listTags } from '#lib/server/tags.ts';
import { parseSearchFilters } from '#lib/search-filters.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	const db = getDb();
	const householdId = householdIdOf(locals);
	const parsed = parseSearchFilters(url.searchParams);
	// Foreign or stale tag ids are dropped so the chips never show a filter that does nothing.
	const filters = {
		...parsed,
		inc: ownTagIds(db, householdId, parsed.inc),
		exc: ownTagIds(db, householdId, parsed.exc)
	};
	return {
		today: locals.today,
		filters,
		meals: searchMeals(db, householdId, filters),
		limit: SEARCH_LIMIT,
		tags: listTags(db, householdId).map(({ id, name, category_id }) => ({ id, name, category_id })),
		categories: listCategories(db, householdId).map(({ id, name }) => ({ id, name })),
		cooks: listCooks(db, householdId)
	};
};

export const actions: Actions = {
	toggleLike: toggleLikeAction,
	request: requestAction,
	plan: planActions.plan
};
