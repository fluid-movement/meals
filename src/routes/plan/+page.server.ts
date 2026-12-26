import { getDb } from '#lib/server/app.ts';
import { householdIdOf } from '#lib/server/household.ts';
import { countPlannedAfter, listCooks, listPickerMeals, listPlan } from '#lib/server/plan.ts';
import { listRequests } from '#lib/server/requests.ts';
import { loadSuggestions } from '#lib/server/suggest.ts';
import { planActions } from '#lib/server/plan-actions.ts';
import { addDays } from '#lib/date.ts';
import { resolvePlanDays } from '#lib/plan-view.ts';
import type { Actions, PageServerLoad } from './$types';

// The plan starts today; ?days= says how many days it shows (whole weeks, seven by default).
export const load: PageServerLoad = async ({ locals, url }) => {
	const db = getDb();
	const householdId = householdIdOf(locals);
	const days = resolvePlanDays(url.searchParams.get('days'));
	const lastDay = addDays(locals.today, days - 1);
	return {
		days,
		today: locals.today,
		items: await listPlan(db, householdId, locals.today, lastDay),
		later: await countPlannedAfter(db, householdId, lastDay),
		meals: await listPickerMeals(db, householdId),
		cooks: await listCooks(db, householdId),
		requests: await listRequests(db, householdId, locals.today),
		// Open requests have their own Wünsche section, so only the scored meals go in the strip.
		suggestions: (await loadSuggestions(db, householdId, locals.today)).scored.slice(0, 4)
	};
};

export const actions: Actions = planActions;
