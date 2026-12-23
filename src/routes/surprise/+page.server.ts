import { getDb } from '#lib/server/app.ts';
import { householdIdOf } from '#lib/server/household.ts';
import { listCooks } from '#lib/server/plan.ts';
import { planActions } from '#lib/server/plan-actions.ts';
import { ownFilters } from '#lib/server/search.ts';
import { loadSuggestions } from '#lib/server/suggest.ts';
import { listCategories, listTags } from '#lib/server/tags.ts';
import { parseSearchFilters } from '#lib/search-filters.ts';
import type { Actions, PageServerLoad } from './$types';

// Same filter URL as the library, so the filters can be bookmarked.
export const load: PageServerLoad = async ({ locals, url }) => {
	const db = getDb();
	const householdId = householdIdOf(locals);
	const filters = await ownFilters(db, householdId, parseSearchFilters(url.searchParams));
	const { requested, scored } = await loadSuggestions(db, householdId, locals.today, filters);
	return {
		today: locals.today,
		filters,
		requested,
		scored,
		tags: (await listTags(db, householdId)).map(({ id, name, category_id }) => ({
			id,
			name,
			category_id
		})),
		categories: (await listCategories(db, householdId)).map(({ id, name }) => ({ id, name })),
		cooks: await listCooks(db, householdId)
	};
};

export const actions: Actions = { plan: planActions.plan };
