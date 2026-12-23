// "… entfernt" toast with "Rückgängig": posts the removed values to a restore form action. It
// does not depend on the component that removed the item, which may be gone by then.
import { deserialize, type ActionResult } from '$app/forms';
import { toast } from 'svelte-sonner';
import { de } from '#lib/i18n/de.ts';
import { settle } from '#lib/submit-form.ts';
import { ACTION_BUTTON, refreshOpenPage, UNDO_BUTTON } from '#lib/sw/client.svelte.ts';

async function send(action: string, fields: Record<string, string>): Promise<ActionResult> {
	/** Set once the whole answer is there. */
	let status: number | undefined;
	try {
		const response = await fetch(action, {
			method: 'POST',
			headers: { accept: 'application/json', 'x-sveltekit-action': 'true' },
			body: new URLSearchParams(fields)
		});
		const body = await response.text();
		status = response.status;
		const result = deserialize(body);
		if (result?.type) return { ...result, status };
	} catch {
		// no answer, or one that is not from the app
	}
	return {
		type: 'error',
		error: { status: status ?? 500, message: '', noAnswer: status === undefined }
	};
}

async function restore(action: string, fields: Record<string, string>) {
	await settle(await send(action, fields), new URL(action, location.href), {
		success: de.common.restored
	});
}

export function undoToast(message: string, action: string, fields: Record<string, string>) {
	toast.success(message, {
		duration: 8000,
		classes: { actionButton: `${ACTION_BUTTON} ${UNDO_BUTTON}` },
		// A new build waited for this toast.
		onAutoClose: refreshOpenPage,
		onDismiss: refreshOpenPage,
		action: { label: de.common.undo, onClick: () => void restore(action, fields) }
	});
}
