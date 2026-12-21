import { error } from '@sveltejs/kit';
import { getDb } from '#lib/server/app.ts';
import { householdIdOf } from '#lib/server/household.ts';
import { listCooks, listPickerMeals, listPlan } from '#lib/server/plan.ts';
import { listRequests } from '#lib/server/requests.ts';
import { loadSuggestions } from '#lib/server/suggest.ts';
import { planActions } from '#lib/server/plan-actions.ts';
import { isIsoDate } from '#lib/date.ts';
import { de } from '#lib/i18n/de.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	if (!isIsoDate(params.date)) error(404, de.errors.notFound);
	const db = getDb();
	const householdId = householdIdOf(locals);
	return {
		date: params.date,
		today: locals.today,
		items: listPlan(db, householdId, params.date, params.date),
		meals: listPickerMeals(db, householdId),
		cooks: listCooks(db, householdId),
		requests: listRequests(db, householdId, locals.today),
		// Open requests have their own Wünsche section, so only the scored meals go in the strip.
		suggestions: loadSuggestions(db, householdId, locals.today).scored.slice(0, 4)
	};
};

export const actions: Actions = planActions;
