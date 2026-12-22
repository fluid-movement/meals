// Stands in for `$app/forms` in component specs: every submit stays in flight until the test
// answers it. Use: vi.mock('$app/forms', () => import('#lib/test/forms-stub.ts')).
import type { ActionResult, SubmitFunction } from '$app/forms';
import { vi } from 'vitest';

type Pending = { formData: FormData; answer: (result: unknown) => Promise<void> };

/** The submits so far, oldest first; empty it before each test. */
export const pending: Pending[] = [];
/** SvelteKit's update(); no form may call it. */
export const update = vi.fn(() => Promise.resolve());
export const applyAction = vi.fn(() => Promise.resolve());

export function enhance(form: HTMLFormElement, submit: SubmitFunction) {
	const run = async (event: SubmitEvent) => {
		const input = {
			action: new URL(form.action),
			formData: new FormData(form, event.submitter),
			formElement: form
		};
		let cancelled = false;
		const cancel = () => (cancelled = true);
		const callback = await submit({ ...input, cancel } as unknown as Parameters<SubmitFunction>[0]);
		if (cancelled) return;
		pending.push({
			formData: input.formData,
			answer: async (result) => {
				await callback?.({ ...input, result: result as ActionResult, update });
			}
		});
	};
	const onsubmit = (event: SubmitEvent) => {
		event.preventDefault();
		void run(event);
	};
	form.addEventListener('submit', onsubmit);
	return { destroy: () => form.removeEventListener('submit', onsubmit) };
}
