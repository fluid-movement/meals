// "… entfernt" toast with "Rückgängig": posts the removed values to a restore form action. It
// does not depend on the component that removed the item, which may be gone by then.
import { deserialize, type ActionResult } from '$app/forms';
import { invalidateAll } from '$app/navigation';
import { toast } from 'svelte-sonner';
import { actionErrorMessage } from '#lib/action-errors.ts';
import { de } from '#lib/i18n/de.ts';

/** The action's result; null when something else answered: the server hook's error or a proxy. */
function readResult(body: string): ActionResult | null {
	try {
		const result = deserialize(body) as ActionResult | null;
		return result?.type ? result : null;
	} catch {
		return null;
	}
}

async function restore(action: string, fields: Record<string, string>) {
	try {
		const response = await fetch(action, {
			method: 'POST',
			headers: { accept: 'application/json', 'x-sveltekit-action': 'true' },
			body: new URLSearchParams(fields)
		});
		const result = readResult(await response.text());
		if (!result || result.type === 'error') {
			toast.error(
				result ? actionErrorMessage({ ...result, status: response.status }) : de.errors.server
			);
			// No refresh: with a failing server it would swap the page for the error page.
			return;
		}
		// Refresh first: the toast should not announce what the page does not show yet.
		await invalidateAll();
		if (result.type === 'success') toast.success(de.common.restored);
		else if (result.type === 'failure') {
			toast.error(actionErrorMessage({ ...result, status: response.status }));
		}
	} catch {
		toast.error(de.errors.network);
	}
}

export function undoToast(message: string, action: string, fields: Record<string, string>) {
	toast.success(message, {
		duration: 8000,
		// Sonner's own button is 24px high; this one is a tap target.
		classes: { actionButton: '!h-11 !px-4 !text-sm' },
		action: { label: de.common.undo, onClick: () => void restore(action, fields) }
	});
}
