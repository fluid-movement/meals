import { error } from '@sveltejs/kit';
import { getDb } from '#lib/server/app.ts';
import { householdIdOf } from '#lib/server/household.ts';
import { listMeals } from '#lib/server/search.ts';
import { getWebsite } from '#lib/server/websites.ts';
import { de } from '#lib/i18n/de.ts';
import { emptyFilters } from '#lib/search-filters.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const db = getDb();
	const householdId = householdIdOf(locals);
	const website = await getWebsite(db, householdId, params.id);
	if (!website) error(404, de.sources.errors.websiteNotFound);
	return {
		website: { host: website.host },
		meals: await listMeals(db, householdId, emptyFilters, null, { website_id: website.id })
	};
};
