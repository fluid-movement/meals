// Form actions for requests: `request` (reusable on meal pages) and `remove`/`assign`.
import { fail, type RequestEvent } from '@sveltejs/kit';
import { de } from '#lib/i18n/de.ts';
import { getDb } from './app';
import { householdIdOf } from './household';
import type { PlanTarget } from './plan';
import { assignRequest, removeRequest, requestMeal } from './requests';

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
	if (!(await removeRequest(getDb(), householdIdOf(locals), text(form, 'id')))) {
		return fail(404, { error: de.requests.notFound });
	}
	return { removed: true };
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
