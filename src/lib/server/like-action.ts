import { error, fail, type RequestEvent } from '@sveltejs/kit';
import { de } from '#lib/i18n/de.ts';
import { getDb } from './app';
import { householdIdOf } from './household';
import { toggleLike } from './meals';

/**
 * Shared `toggleLike` form action: expects a form field `id`; the meal is verified against the
 * caller's household. Reuse as `actions = { toggleLike: toggleLikeAction }`.
 */
export async function toggleLikeAction({
	locals,
	request
}: Pick<RequestEvent, 'locals' | 'request'>) {
	const id = (await request.formData()).get('id');
	if (typeof id !== 'string') return fail(400, { error: de.meals.notFound });
	const liked = await toggleLike(getDb(), householdIdOf(locals), id);
	if (liked === undefined) error(404, de.meals.notFound);
	return { liked, id };
}
