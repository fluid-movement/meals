import { getDb } from '#lib/server/app.ts';
import { householdIdOf } from '#lib/server/household.ts';
import { planActions } from '#lib/server/plan-actions.ts';
import { loadStats } from '#lib/server/stats.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) =>
	loadStats(getDb(), householdIdOf(locals), locals.today);

// The Wiederentdecken strip plans a meal for today's dinner.
export const actions: Actions = { plan: planActions.plan };
