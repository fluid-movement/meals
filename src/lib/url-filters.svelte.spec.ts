// The filter state between a tap and the server's reply. The router is stubbed: `goto` records the
// requested URLs, and the test starts and finishes the navigations through `navigating`.
import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	emptyFilters,
	parseSearchFilters,
	withTagState,
	type SearchFilters
} from './search-filters.ts';
import { urlFilters } from './url-filters.svelte.ts';

type Navigating = { to: { url: URL } | null; type: string | null };

const goto = vi.hoisted(() => vi.fn<(url: string) => Promise<void>>());
const router = $state<{ navigating: Navigating }>({ navigating: { to: null, type: null } });

vi.mock('$app/navigation', () => ({ goto }));
vi.mock('$app/state', () => ({
	page: { url: new URL('http://localhost/search') },
	navigating: {
		get to() {
			return router.navigating.to;
		},
		get type() {
			return router.navigating.type;
		}
	}
}));

const at = (path: string) => new URL(path, 'http://localhost');
let loaded = $state.raw<SearchFilters>(emptyFilters);
let filters: ReturnType<typeof urlFilters>;
let destroy: () => void;

function start(path: string, type: string) {
	router.navigating = { to: { url: at(path) }, type };
	flushSync();
}
/** The reply arrives: new data, then the navigation is over. */
function finish(data: SearchFilters) {
	loaded = data;
	router.navigating = { to: null, type: null };
	flushSync();
}
const lastUrl = () => goto.mock.lastCall?.[0];
const tapTag = (id: string, state: 'include' | 'exclude' | 'neutral') => {
	filters.change((f) => withTagState(f, id, state));
	start(lastUrl()!, 'goto');
};
const type = (q: string) => {
	filters.inputs.values.q = q;
	filters.inputs.typed();
};

beforeEach(() => {
	vi.useFakeTimers();
	goto.mockReset().mockResolvedValue();
	loaded = emptyFilters;
	router.navigating = { to: null, type: null };
	destroy = $effect.root(() => {
		filters = urlFilters('/search', () => loaded);
	});
	flushSync();
});
afterEach(() => {
	destroy();
	vi.useRealTimers();
});

describe('urlFilters', () => {
	it('builds every change on the latest requested filters and shows it before the reply', () => {
		tapTag('a', 'include');
		expect(filters.current.inc).toEqual(['a']);
		tapTag('b', 'include');
		filters.change((f) => ({ ...f, effort: 2 }));
		expect(lastUrl()).toBe('/search?inc=a&inc=b&effort=2');
		expect(filters.current).toEqual({ ...emptyFilters, inc: ['a', 'b'], effort: 2 });
	});

	it('keeps a pending change when a refresh delivers the old filters again', () => {
		tapTag('a', 'include');
		loaded = { ...emptyFilters };
		flushSync();
		expect(filters.current.inc).toEqual(['a']);
	});

	it("shows the server's filters once the reply is in", () => {
		tapTag('unknown', 'include');
		finish({ ...emptyFilters });
		expect(filters.current.inc).toEqual([]);
	});

	it('applies waiting text together with a tap, and text typed after it', () => {
		type('Suppe');
		tapTag('a', 'include');
		expect(lastUrl()).toBe('/search?q=Suppe&inc=a');
		type('Suppen ');
		vi.advanceTimersByTime(300);
		expect(lastUrl()).toBe('/search?q=Suppen&inc=a');
	});

	it('does not touch text that is still being typed when a reply arrives', () => {
		type('Sup');
		vi.advanceTimersByTime(300);
		start(lastUrl()!, 'goto');
		type('Suppe');
		finish({ ...emptyFilters, q: 'Sup' });
		expect(filters.inputs.values.q).toBe('Suppe');
		vi.advanceTimersByTime(300);
		expect(lastUrl()).toBe('/search?q=Suppe');
	});

	it('follows a navigation started elsewhere and drops pending taps and typed text', () => {
		tapTag('a', 'include');
		type('Suppe');
		goto.mockClear();
		start('/search?exc=b&maxMinutes=20', 'popstate');
		expect(filters.current).toEqual(parseSearchFilters(at('/?exc=b&maxMinutes=20').searchParams));
		expect(filters.inputs.values).toEqual({ q: '', maxMinutes: '20' });
		vi.advanceTimersByTime(1000);
		expect(goto).not.toHaveBeenCalled();
	});

	it('never applies waiting text once the user leaves, even with a tap still pending', () => {
		tapTag('a', 'include');
		type('Suppe');
		goto.mockClear();
		start('/plan', 'link');
		vi.advanceTimersByTime(1000);
		expect(goto).not.toHaveBeenCalled();
	});

	it('reset clears pending changes and waiting text', () => {
		tapTag('a', 'include');
		type('Suppe');
		filters.reset();
		expect(lastUrl()).toBe('/search');
		expect(filters.current).toEqual(emptyFilters);
		expect(filters.inputs.values).toEqual({ q: '', maxMinutes: '' });
	});
});
