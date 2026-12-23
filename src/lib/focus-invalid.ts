import { tick } from 'svelte';

/** After a refused save: puts the focus on the first wrong field and brings it into view. */
export async function focusInvalid(form: HTMLFormElement): Promise<void> {
	await tick();
	const wrong = form.querySelector<HTMLElement>('[aria-invalid="true"]');
	if (!wrong) return;
	// A radio group is marked as a whole; its current item takes the focus.
	const target = wrong.querySelector<HTMLElement>('[tabindex="0"]') ?? wrong;
	// Centred, so the fixed navigation on a phone does not cover it.
	target.scrollIntoView({ block: 'center' });
	target.focus({ preventScroll: true });
}
