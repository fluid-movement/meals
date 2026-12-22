// German text for a failed form action, so "not found" is only claimed for a 404.
import type { ActionResult } from '$app/forms';
import { de } from '#lib/i18n/de.ts';

export function actionErrorMessage(
	result: Extract<ActionResult, { type: 'failure' | 'error' }>
): string {
	if (result.status === 404) return de.meals.notFound;
	// A request that never got an answer has no status.
	if (result.type === 'error') return result.status ? de.errors.server : de.errors.network;
	const message: unknown = result.data?.error;
	return typeof message === 'string' ? message : de.errors.generic;
}
