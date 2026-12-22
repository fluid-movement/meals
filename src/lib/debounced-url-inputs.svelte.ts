// Text inputs that mirror URL query values: typing is applied to the URL after a short pause
// (Enter applies at once). Following the URL is up to the caller (src/lib/url-filters.svelte.ts),
// which knows whether a navigation is its own.
import { untrack } from 'svelte';

export const FILTER_DEBOUNCE_MS = 300;

/**
 * Call during component init. `source` returns the values currently in the URL (as strings), the
 * inputs start with them; `commit` writes the edited values to the URL.
 */
export function debouncedUrlInputs<T extends Record<string, string>>(
	source: () => T,
	commit: () => void,
	delay = FILTER_DEBOUNCE_MS
) {
	const values = $state<T>({ ...untrack(source) });
	let timer: ReturnType<typeof setTimeout> | undefined;

	/** Drops the waiting commit; the inputs keep their text. */
	const cancel = () => {
		clearTimeout(timer);
		timer = undefined;
	};

	const flush = () => {
		cancel();
		commit();
	};

	const typed = () => {
		cancel();
		timer = setTimeout(flush, delay);
	};

	/** Replaces the inputs without committing. */
	const set = (next: T) => {
		cancel();
		Object.assign(values, next);
	};

	$effect(() => cancel);

	return {
		values,
		typed,
		flush,
		cancel,
		set,
		/** Whether typed text still waits for its commit. */
		waiting: () => timer !== undefined,
		onenter: (e: KeyboardEvent) => {
			if (e.key !== 'Enter') return;
			e.preventDefault();
			flush();
		}
	};
}
