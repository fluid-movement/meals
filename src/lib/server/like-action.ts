import { fail, type RequestEvent } from '@sveltejs/kit';
import { de } from '#lib/i18n/de.ts';
import { getDb } from './app';
import { householdIdOf } from './household';
import { setLiked } from './meals';

/**
 * Shared `toggleLike` form action: expects the form fields `id` and `liked` ("1" or "0", the
 * desired state, so repeated requests are idempotent); the meal is verified against the
 * caller's household. Reuse as `actions = { toggleLike: toggleLikeAction }`.
 */
export async function toggleLikeAction({
	locals,
	request
}: Pick<RequestEvent, 'locals' | 'request'>) {
	const form = await request.formData();
	const id = form.get('id');
	const desired = form.get('liked');
	if (typeof id !== 'string' || (desired !== '1' && desired !== '0')) {
		return fail(400, { error: de.meals.notFound });
	}
	const liked = await setLiked(getDb(), householdIdOf(locals), id, desired === '1');
	if (liked === undefined) return fail(404, { error: de.meals.notFound });
	return { liked, id };
}
