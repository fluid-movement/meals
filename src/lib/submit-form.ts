// How every form saves: `submitForm` for forms, `settle` for the callers with a request of their
// own (the heart, the undo toast).
import { applyAction, enhance, type ActionResult } from '$app/forms';
import { fromAction } from 'svelte/attachments';
import { toast } from 'svelte-sonner';
import { actionErrorMessage, isLoginRedirect } from '#lib/action-errors.ts';
import { refreshPage, sessionExpired, sessionProven } from '#lib/sw/client.svelte.ts';

export type SubmitOptions = {
	/** Toast shown when the change is stored; omit for silent actions such as reordering. */
	success?: string;
	/** Gets the action's returned data and the URL it was posted to. */
	onsuccess?: (data: Record<string, unknown> | undefined, action: URL) => void;
	/** What a refused save answered, for the form that sent it; null when that form is sent again. */
	onfailure?: (data: Record<string, unknown> | null) => void;
};

/**
 * What a result means to the user. Confirms first, then refreshes. Never SvelteKit's update(): it
 * would move the page to the action's URL, reset the focus and swap the page for the error page.
 */
export async function settle(
	result: ActionResult,
	action: URL,
	{ success, onsuccess, onfailure }: SubmitOptions = {}
): Promise<void> {
	if (isLoginRedirect(result)) return sessionExpired();
	if (result.type === 'error') {
		toast.error(actionErrorMessage(result));
		// The change may be stored although its answer was lost.
		return refreshPage();
	}
	sessionProven();
	if (result.type === 'failure') {
		if (typeof result.data?.error === 'string') toast.error(result.data.error);
		onfailure?.(result.data ?? {});
		// The page shows something that is gone.
		if (result.status === 404) await refreshPage();
		return;
	}
	if (result.type === 'redirect') await applyAction(result);
	else onsuccess?.(result.data, action);
	if (success) toast.success(success);
	if (result.type === 'success') await refreshPage();
}

/** `aria-busy` drops a second submit and dims the form; a disabled button would lose the focus. */
export const submitForm = (options: SubmitOptions = {}) =>
	fromAction(enhance, () => ({ action, formElement, cancel }) => {
		if (formElement.ariaBusy === 'true') return cancel();
		formElement.ariaBusy = 'true';
		options.onfailure?.(null);
		return ({ result }) => {
			formElement.ariaBusy = null;
			return settle(result, action, options);
		};
	});

/**
 * The entry open in a sheet or dialog is gone from the data (the partner removed it). Says so,
 * unless an own action that was refused for this reason has just done it.
 */
export function toastGone(message: string): void {
	if (toast.getActiveToasts().some((x) => 'title' in x && x.title === message)) return;
	toast.error(message);
}
