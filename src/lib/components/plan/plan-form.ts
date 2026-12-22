// Progressive enhancement for planner forms: toast the outcome, then refresh the page data.
import { enhance } from '$app/forms';
import { fromAction } from 'svelte/attachments';
import { toast } from 'svelte-sonner';
import { actionErrorMessage } from '#lib/action-errors.ts';
import { de } from '#lib/i18n/de.ts';

export type PlanFormOptions = {
	/** Toast shown on success; omit for silent actions such as reordering. */
	success?: string;
	/** Gets the action's returned data and the URL it was posted to. */
	onsuccess?: (data: Record<string, unknown> | undefined, action: URL) => void;
	onbusy?: (busy: boolean) => void;
};

export function planForm({ success, onsuccess, onbusy }: PlanFormOptions = {}) {
	return fromAction(enhance, () => ({ action }) => {
		onbusy?.(true);
		return async ({ result, update }) => {
			onbusy?.(false);
			if (result.type === 'success') {
				if (success) toast.success(success);
				onsuccess?.(result.data, action);
			} else if (result.type === 'failure') {
				const message = result.data?.error;
				toast.error(typeof message === 'string' ? message : de.errors.generic);
			} else if (result.type === 'error') {
				toast.error(actionErrorMessage(result));
			}
			// update() on an error would swap the whole page for the error page.
			if (result.type !== 'error') await update({ reset: false });
		};
	});
}
