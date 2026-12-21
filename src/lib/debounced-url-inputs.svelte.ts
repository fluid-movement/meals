// Text inputs that mirror URL query values: typing is applied to the URL after a short pause
// (Enter applies at once), and whenever the URL itself changes (nav link, back/forward, reset)
// the inputs show the URL values again. Shared by /search and /surprise.
import { untrack } from 'svelte';
import { beforeNavigate } from '$app/navigation';
import { page } from '$app/state';

export const FILTER_DEBOUNCE_MS = 300;

/**
 * Call during component init. `source` returns the values currently in the URL (as strings);
 * `commit` writes edited values to the URL.
 */
export function debouncedUrlInputs<T extends Record<string, string>>(
	source: () => T,
	commit: (values: T) => void,
	delay = FILTER_DEBOUNCE_MS
) {
	const values = $state<T>({ ...untrack(source) });
	// What the URL is known to hold from our side: the last value we pushed or read from it.
	// A URL value that differs from it came from elsewhere and replaces the typed text.
	const known: Record<string, string> = { ...untrack(source) };
	let timer: ReturnType<typeof setTimeout> | undefined;

	const cancel = () => {
		clearTimeout(timer);
		timer = undefined;
	};

	const flush = () => {
		cancel();
		// Number inputs bind numbers (null when empty); the URL side compares strings.
		for (const key of Object.keys(values)) known[key] = String(values[key] ?? '');
		commit({ ...values });
	};

	const typed = () => {
		cancel();
		timer = setTimeout(flush, delay);
	};

	/** Replaces the inputs without committing (used before the caller navigates itself). */
	const set = (next: T) => {
		cancel();
		Object.assign(values, next);
		Object.assign(known, next);
	};

	$effect(() => {
		const url = source();
		untrack(() => {
			let external = false;
			for (const key of Object.keys(url)) {
				if (url[key] === known[key]) continue;
				known[key] = url[key];
				(values as Record<string, string>)[key] = url[key];
				external = true;
			}
			// Typed text that never reached the URL is stale once the URL moved on.
			if (external) cancel();
		});
	});

	// A pending apply must never pull the user back once they navigate to another page.
	beforeNavigate(({ to }) => {
		if (to && to.url.pathname !== page.url.pathname) cancel();
	});
	$effect(() => cancel);

	return {
		values,
		typed,
		flush,
		set,
		onenter: (e: KeyboardEvent) => {
			if (e.key !== 'Enter') return;
			e.preventDefault();
			flush();
		}
	};
}
