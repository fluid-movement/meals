import { getDb } from '#lib/server/app.ts';
import { householdIdOf } from '#lib/server/household.ts';
import { listCooks } from '#lib/server/plan.ts';
import { listRequests } from '#lib/server/requests.ts';
import {
	assignRequestAction,
	removeRequestAction,
	restoreRequestAction
} from '#lib/server/requests-actions.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const db = getDb();
	const householdId = householdIdOf(locals);
	return {
		today: locals.today,
		requests: await listRequests(db, householdId, locals.today),
		cooks: await listCooks(db, householdId)
	};
};

export const actions: Actions = {
	remove: removeRequestAction,
	restore: restoreRequestAction,
	assign: assignRequestAction
};
