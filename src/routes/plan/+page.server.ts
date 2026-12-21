import { getDb } from '#lib/server/app.ts';
import { householdIdOf } from '#lib/server/household.ts';
import { listCooks, listPickerMeals, listPlan } from '#lib/server/plan.ts';
import { listRequests } from '#lib/server/requests.ts';
import { loadSuggestions } from '#lib/server/suggest.ts';
import { planActions } from '#lib/server/plan-actions.ts';
import { addDays } from '#lib/date.ts';
import { resolveWeek } from '#lib/plan-view.ts';
import type { Actions, PageServerLoad } from './$types';

// ?week=YYYY-MM-DD selects the week (any date maps to its Monday); default is the current week.
export const load: PageServerLoad = async ({ locals, url }) => {
	const db = getDb();
	const householdId = householdIdOf(locals);
	const week = resolveWeek(url.searchParams.get('week'), locals.today);
	return {
		week,
		today: locals.today,
		items: await listPlan(db, householdId, week, addDays(week, 6)),
		meals: await listPickerMeals(db, householdId),
		cooks: await listCooks(db, householdId),
		requests: await listRequests(db, householdId, locals.today),
		// Open requests have their own Wünsche section, so only the scored meals go in the strip.
		suggestions: (await loadSuggestions(db, householdId, locals.today)).scored.slice(0, 4)
	};
};

export const actions: Actions = planActions;
