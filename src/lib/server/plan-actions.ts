// Form actions shared by the week (/plan) and day (/plan/[date]) pages.
import { fail, type RequestEvent } from '@sveltejs/kit';
import { getDb } from './app';
import { formText } from './form';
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
import { mealSchema, plannedNoteError } from '#lib/meal-schema.ts';

/** Date and slot from the form, unchecked: plan.ts rejects an invalid date or slot. */
function target(form: FormData): PlanTarget {
	return { date: formText(form, 'date'), slot: formText(form, 'slot') as PlanTarget['slot'] };
}

/** "" means "nobody chosen", stored as null. */
function cook(form: FormData): string | null {
	return formText(form, 'cook_user_id') || null;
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
			meal_id: formText(form, 'meal_id'),
			cook_user_id: cook(form)
		});
		return respond(result, 'plan');
	},
	quickCreate: async (event: Event) => {
		const { db, householdId, form } = await read(event);
		const name = mealSchema.shape.name.safeParse(formText(form, 'name'));
		if (!name.success) {
			return fail(400, { action: 'quickCreate', error: name.error.issues[0].message });
		}
		return respond(
			await quickCreateAndPlan(db, householdId, name.data, {
				...target(form),
				cook_user_id: cook(form)
			}),
			'quickCreate'
		);
	},
	move: async (event: Event) => {
		const { db, householdId, form } = await read(event);
		return respond(
			await movePlannedItem(db, householdId, formText(form, 'id'), target(form)),
			'move'
		);
	},
	duplicate: async (event: Event) => {
		const { db, householdId, form } = await read(event);
		return respond(
			await duplicatePlannedItem(db, householdId, formText(form, 'id'), target(form)),
			'duplicate'
		);
	},
	reorder: async (event: Event) => {
		const { db, householdId, form } = await read(event);
		const direction = formText(form, 'direction') === 'up' ? 'up' : 'down';
		return respond(
			await reorderPlannedItem(db, householdId, formText(form, 'id'), direction),
			'reorder'
		);
	},
	update: async (event: Event) => {
		const { db, householdId, form } = await read(event);
		const note = formText(form, 'note');
		const tooLong = plannedNoteError(note);
		if (tooLong) return fail(400, { action: 'update', error: tooLong });
		return respond(
			await updatePlannedItem(db, householdId, formText(form, 'id'), {
				note,
				cook_user_id: cook(form)
			}),
			'update'
		);
	},
	remove: async (event: Event) => {
		const { db, householdId, form } = await read(event);
		const result = await deletePlannedItem(db, householdId, formText(form, 'id'));
		if (!result.ok) return respond(result, 'remove');
		return { action: 'remove', id: result.id, removed: result.removed };
	},
	restore: async (event: Event) => {
		const { db, householdId, form } = await read(event);
		const result = await restorePlannedItem(db, householdId, {
			...target(form),
			id: formText(form, 'id'),
			meal_id: formText(form, 'meal_id'),
			note: formText(form, 'note') || null,
			cook_user_id: cook(form),
			sort_order: Number(formText(form, 'sort_order') || NaN)
		});
		return respond(result, 'restore');
	}
};
