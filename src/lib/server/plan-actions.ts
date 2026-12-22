// Form actions shared by the week (/plan) and day (/plan/[date]) pages.
import { fail, type RequestEvent } from '@sveltejs/kit';
import { getDb } from './app';
import { householdIdOf } from './household';
import {
	createPlannedItem,
	deletePlannedItem,
	duplicatePlannedItem,
	movePlannedItem,
	quickCreateAndPlan,
	reorderPlannedItem,
	restorePlannedItem,
	updatePlannedItem,
	type PlanResult,
	type PlanTarget
} from './plan';
import { assignRequestAction } from './requests-actions';
import { de } from '#lib/i18n/de.ts';

function text(form: FormData, name: string): string {
	const value = form.get(name);
	return typeof value === 'string' ? value : '';
}

/** Date and slot from the form, unchecked: plan.ts rejects an invalid date or slot. */
function target(form: FormData): PlanTarget {
	return { date: text(form, 'date'), slot: text(form, 'slot') as PlanTarget['slot'] };
}

/** "" means "nobody chosen", stored as null. */
function cook(form: FormData): string | null {
	return text(form, 'cook_user_id') || null;
}

function respond(result: PlanResult, action: string) {
	if (result.ok) return { action, id: result.id };
	const status = result.reason === 'not_found' ? 404 : 400;
	return fail(status, { action, error: de.plan.errors[result.reason] });
}

type Event = RequestEvent;

async function read(event: Event) {
	return {
		db: getDb(),
		householdId: householdIdOf(event.locals),
		form: await event.request.formData()
	};
}

export const planActions = {
	assignRequest: assignRequestAction,
	plan: async (event: Event) => {
		const { db, householdId, form } = await read(event);
		const result = await createPlannedItem(db, householdId, {
			...target(form),
			meal_id: text(form, 'meal_id'),
			cook_user_id: cook(form)
		});
		return respond(result, 'plan');
	},
	quickCreate: async (event: Event) => {
		const { db, householdId, form } = await read(event);
		const name = text(form, 'name').trim();
		if (!name) return fail(400, { action: 'quickCreate', error: de.plan.errors.nameRequired });
		return respond(
			await quickCreateAndPlan(db, householdId, name, {
				...target(form),
				cook_user_id: cook(form)
			}),
			'quickCreate'
		);
	},
	move: async (event: Event) => {
		const { db, householdId, form } = await read(event);
		return respond(await movePlannedItem(db, householdId, text(form, 'id'), target(form)), 'move');
	},
	duplicate: async (event: Event) => {
		const { db, householdId, form } = await read(event);
		return respond(
			await duplicatePlannedItem(db, householdId, text(form, 'id'), target(form)),
			'duplicate'
		);
	},
	reorder: async (event: Event) => {
		const { db, householdId, form } = await read(event);
		const direction = text(form, 'direction') === 'up' ? 'up' : 'down';
		return respond(
			await reorderPlannedItem(db, householdId, text(form, 'id'), direction),
			'reorder'
		);
	},
	update: async (event: Event) => {
		const { db, householdId, form } = await read(event);
		return respond(
			await updatePlannedItem(db, householdId, text(form, 'id'), {
				note: text(form, 'note'),
				cook_user_id: cook(form)
			}),
			'update'
		);
	},
	remove: async (event: Event) => {
		const { db, householdId, form } = await read(event);
		const result = await deletePlannedItem(db, householdId, text(form, 'id'));
		if (!result.ok) return respond(result, 'remove');
		return { action: 'remove', id: result.id, removed: result.removed };
	},
	restore: async (event: Event) => {
		const { db, householdId, form } = await read(event);
		const result = await restorePlannedItem(db, householdId, {
			...target(form),
			id: text(form, 'id'),
			meal_id: text(form, 'meal_id'),
			note: text(form, 'note') || null,
			cook_user_id: cook(form),
			sort_order: Number(text(form, 'sort_order') || NaN)
		});
		return respond(result, 'restore');
	}
};
