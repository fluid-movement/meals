// Form actions for requests: `request` (reusable on meal pages) and `remove`/`restore`/`assign`.
import { fail, type RequestEvent } from '@sveltejs/kit';
import { de } from '#lib/i18n/de.ts';
import { getDb } from './app';
import { householdIdOf } from './household';
import type { PlanTarget } from './plan';
import { assignRequest, removeRequest, requestMeal, restoreRequest } from './requests';

type Event = Pick<RequestEvent, 'locals' | 'request'>;

const text = (form: FormData, name: string) => {
	const value = form.get(name);
	return typeof value === 'string' ? value : '';
};

/** Form fields `id` (meal) and optional `note`. Returns { requested: 'created' | 'exists' }. */
export async function requestAction({ locals, request }: Event) {
	const form = await request.formData();
	const result = await requestMeal(
		getDb(),
		householdIdOf(locals),
		text(form, 'id'),
		locals.user?.id ?? null,
		text(form, 'note')
	);
	if (result === 'invalid_meal') return fail(404, { error: de.meals.notFound });
	return { requested: result };
}

/** Form field `id` (request). */
export async function removeRequestAction({ locals, request }: Event) {
	const form = await request.formData();
	const removed = await removeRequest(getDb(), householdIdOf(locals), text(form, 'id'));
	if (!removed) return fail(404, { error: de.requests.notFound });
	return { removed };
}

/** Form fields `meal_id`, `requested_at` (ISO), optional `requested_by` and `note`. */
export async function restoreRequestAction({ locals, request }: Event) {
	const form = await request.formData();
	const result = await restoreRequest(getDb(), householdIdOf(locals), {
		meal_id: text(form, 'meal_id'),
		requested_at: new Date(text(form, 'requested_at')),
		requested_by: text(form, 'requested_by') || null,
		note: text(form, 'note') || null
	});
	if (result === 'invalid_meal') return fail(404, { error: de.meals.notFound });
	if (result === 'invalid_date') return fail(400, { error: de.errors.generic });
	return { restored: result };
}

/** Form fields `id` (request), `date`, `slot`, optional `cook_user_id`. */
export async function assignRequestAction({ locals, request }: Event) {
	const form = await request.formData();
	const target = { date: text(form, 'date'), slot: text(form, 'slot') } as PlanTarget;
	const result = await assignRequest(
		getDb(),
		householdIdOf(locals),
		text(form, 'id'),
		target,
		text(form, 'cook_user_id') || null
	);
	if (result.ok) return { assigned: result.id };
	if (result.reason === 'request_not_found') return fail(404, { error: de.requests.notFound });
	return fail(400, { error: de.plan.errors[result.reason] });
}
