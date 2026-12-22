// What a form action's result means to the user: German text for a failed one, so "not found" is
// only claimed for a 404, and the auth guard's redirect, which looks like a successful save.
import type { ActionResult } from '$app/forms';
import { de } from '#lib/i18n/de.ts';

export function actionErrorMessage(
	result: Extract<ActionResult, { type: 'failure' | 'error' }>
): string {
	// Only the action's own status: a proxy's 404 says nothing about the meal.
	if (result.status === 404) return de.meals.notFound;
	if (result.type === 'error') {
		return result.status || isAnswered(result.error) ? de.errors.server : de.errors.network;
	}
	const message: unknown = result.data?.error;
	return typeof message === 'string' ? message : de.errors.generic;
}

/**
 * True when a server or proxy sent this error. Answers that are no action result (an error in the
 * server hook, a proxy's error page) have their status only here. A failed fetch has status 500
 * too, SvelteKit's fallback, so src/hooks.client.ts marks it with `noAnswer`.
 */
function isAnswered(error: Partial<App.Error> | undefined): boolean {
	return !!error?.status && !error.noAnswer;
}

/** True when the session has expired: the auth guard answered, and nothing was saved. */
export function isLoginRedirect(result: ActionResult): boolean {
	// The location is a path, or an absolute URL when fetch followed an HTTP redirect.
	return (
		result.type === 'redirect' && new URL(result.location, location.origin).pathname === '/login'
	);
}
