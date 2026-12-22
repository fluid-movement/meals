// What a failed request of a form action means to the user, in German, and how to recognize the
// auth guard's redirect, which looks like a successful save.
import type { ActionResult } from '$app/forms';
import { de } from '#lib/i18n/de.ts';

/** True when only a proxy answered: nobody knows whether the change was stored. */
export const isGatewayStatus = (status: number) => status >= 502 && status <= 504;

/**
 * The text for a submit without a usable answer. Only the app's own answer says that it did not
 * work; without one, or with a proxy's, the change may be stored.
 */
export function actionErrorMessage(result: Extract<ActionResult, { type: 'error' }>): string {
	// Answers that are no action result (an error in the server hook, a proxy's error page) have
	// their status only in `error`. A failed fetch has status 500 there too, SvelteKit's fallback,
	// so src/hooks.client.ts marks it with `noAnswer`.
	const { status, noAnswer } = result.error;
	const answered = result.status ?? (noAnswer ? undefined : status);
	return !answered || isGatewayStatus(answered) ? de.errors.lost : de.errors.server;
}

/** True when the session has expired: the auth guard answered, and nothing was saved. */
export function isLoginRedirect(result: ActionResult): boolean {
	// The location is a path, or an absolute URL when fetch followed an HTTP redirect.
	return (
		result.type === 'redirect' && new URL(result.location, location.origin).pathname === '/login'
	);
}
