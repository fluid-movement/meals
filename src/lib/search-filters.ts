// Search filters as they live in the URL (?q=&inc=&exc=&maxMinutes=&effort=&liked=1&archived=1). Shared by the
// server load and the client so a search can be bookmarked. Values are only syntax-checked here;
// the server drops tag ids that do not belong to the household.

export type SearchFilters = {
	q: string;
	/** Tag ids a meal must have (all of them). */
	inc: string[];
	/** Tag ids a meal must not have (any of them). */
	exc: string[];
	/** Max prep + cook minutes. */
	maxMinutes: number | null;
	/** Max effort (1 to 3). */
	effort: number | null;
	liked: boolean;
	/** Only archived meals instead of the active ones. */
	archived: boolean;
};

export const emptyFilters: SearchFilters = {
	q: '',
	inc: [],
	exc: [],
	maxMinutes: null,
	effort: null,
	liked: false,
	archived: false
};

/** Whether a text or a filter narrows the list. The archive does not: it is a whole list. */
export const isFiltered = (f: SearchFilters) =>
	!!f.q.trim() ||
	f.inc.length > 0 ||
	f.exc.length > 0 ||
	f.maxMinutes !== null ||
	f.effort !== null ||
	f.liked;

/** How many filters are set, the archive included. The text does not count: its field shows it. */
export const filterCount = (f: SearchFilters) =>
	f.inc.length +
	f.exc.length +
	[f.maxMinutes !== null, f.effort !== null, f.liked, f.archived].filter(Boolean).length;

/** Postgres rejects NUL characters, so a crafted URL must not get one into a query. */
export const withoutNul = (value: string) => value.replaceAll('\0', '');

const unique = (values: string[]) => [...new Set(values.map(withoutNul).filter(Boolean))];

function positiveInt(value: string | null, max: number): number | null {
	if (!value || !/^\d+$/.test(value)) return null;
	const n = Number(value);
	return n >= 1 && n <= max ? n : null;
}

export function parseSearchFilters(params: URLSearchParams): SearchFilters {
	const inc = unique(params.getAll('inc'));
	return {
		q: withoutNul(params.get('q') ?? '').trim(),
		inc,
		// A tag can't be both: include wins.
		exc: unique(params.getAll('exc')).filter((id) => !inc.includes(id)),
		maxMinutes: positiveInt(params.get('maxMinutes'), 100_000),
		effort: positiveInt(params.get('effort'), 3),
		liked: params.get('liked') === '1',
		archived: params.get('archived') === '1'
	};
}

export function serializeSearchFilters(filters: SearchFilters): URLSearchParams {
	const params = new URLSearchParams();
	if (filters.q.trim()) params.set('q', filters.q.trim());
	for (const id of filters.inc) params.append('inc', id);
	for (const id of filters.exc) params.append('exc', id);
	if (filters.maxMinutes) params.set('maxMinutes', String(filters.maxMinutes));
	if (filters.effort) params.set('effort', String(filters.effort));
	if (filters.liked) params.set('liked', '1');
	if (filters.archived) params.set('archived', '1');
	return params;
}

export type TagState = 'neutral' | 'include' | 'exclude';

/** Tri-state chip cycle: neutral -> include -> exclude -> neutral. */
export function nextTagState(state: TagState): TagState {
	return state === 'neutral' ? 'include' : state === 'include' ? 'exclude' : 'neutral';
}

export function tagStateOf(filters: SearchFilters, tagId: string): TagState {
	return filters.inc.includes(tagId)
		? 'include'
		: filters.exc.includes(tagId)
			? 'exclude'
			: 'neutral';
}

export function withTagState(
	filters: SearchFilters,
	tagId: string,
	state: TagState
): SearchFilters {
	const inc = filters.inc.filter((id) => id !== tagId);
	const exc = filters.exc.filter((id) => id !== tagId);
	if (state === 'include') inc.push(tagId);
	if (state === 'exclude') exc.push(tagId);
	return { ...filters, inc, exc };
}
