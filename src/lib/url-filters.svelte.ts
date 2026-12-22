// Filter controls of /search and /surprise. The URL is the source of truth, but its data arrives
// only with the server's reply. Until then the controls show the requested filters, and every
// change builds on those, so quick taps add up instead of dropping each other.
import { untrack } from 'svelte';
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { navigating, page } from '$app/state';
import { debouncedUrlInputs } from './debounced-url-inputs.svelte.ts';
import {
	emptyFilters,
	parseSearchFilters,
	serializeSearchFilters,
	type SearchFilters
} from './search-filters.ts';

const inputValues = (filters: SearchFilters) => ({
	q: filters.q,
	maxMinutes: filters.maxMinutes ? String(filters.maxMinutes) : ''
});

/**
 * Call during component init. `loaded` returns the filters of the loaded data; `onchange` runs
 * whenever the user changes a filter here (not when the URL changes from elsewhere).
 */
export function urlFilters(
	path: '/search' | '/surprise',
	loaded: () => SearchFilters,
	{ onchange }: { onchange?: () => void } = {}
) {
	// Filters of the running navigation to this page; null once its data is in, then the server's
	// filters show (it drops unknown tags). A data refresh does not touch it.
	let requested = $state.raw<SearchFilters | null>(null);
	const current = $derived(requested ?? loaded());

	const inputs = debouncedUrlInputs(
		() => inputValues(loaded()),
		() => change((filters) => filters)
	);

	/** Applies an edit of the latest requested filters, together with text typed so far. */
	function change(edit: (filters: SearchFilters) => SearchFilters) {
		inputs.cancel();
		// Number inputs bind numbers (null when empty).
		const minutes = Number(inputs.values.maxMinutes);
		const next = edit({
			...current,
			q: inputs.values.q,
			maxMinutes: Number.isInteger(minutes) && minutes > 0 ? minutes : null
		});
		const params = serializeSearchFilters(next);
		requested = parseSearchFilters(params);
		onchange?.();
		const query = params.toString();
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- same page, only the query changes
		void goto(`${resolve(path)}${query ? `?${query}` : ''}`, { replace: true, reset: false });
	}

	function reset() {
		inputs.set(inputValues(emptyFilters));
		change(() => emptyFilters);
	}

	/** A navigation started elsewhere (nav link, back/forward) replaces taps and typed text. */
	function follow(filters: SearchFilters) {
		requested = filters;
		inputs.set(inputValues(filters));
	}

	function settle() {
		if (!requested) return;
		requested = null;
		if (inputs.waiting()) return;
		// Values the server did not take (e.g. 0 minutes) disappear; a trailing space may stay.
		const server = inputValues(loaded());
		if (
			String(inputs.values.q).trim() !== server.q ||
			String(inputs.values.maxMinutes ?? '') !== server.maxMinutes
		) {
			inputs.set(server);
		}
	}

	// `navigating` and not `beforeNavigate`, which SvelteKit skips while a navigation is running.
	$effect(() => {
		const { to, type } = navigating;
		untrack(() => {
			if (!to) settle();
			// A waiting commit must never pull the user back once they leave.
			else if (to.url.pathname !== page.url.pathname) inputs.cancel();
			// The only `goto`s to this page are the ones in `change`.
			else if (type !== 'goto') follow(parseSearchFilters(to.url.searchParams));
		});
	});

	return {
		/** The latest requested filters: what the controls show. */
		get current() {
			return current;
		},
		inputs,
		change,
		reset
	};
}
