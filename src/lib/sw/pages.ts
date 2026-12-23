// The page lists of the freshness contract and the cache names. Shared by the worker and the app.
export const PAGES_CACHE = 'data-pages';
/** Newest saved pages kept. This also bounds the build files that are kept for them. */
export const MAX_SAVED = 50;

/** Read-only pages that open offline once visited. `/meals/new` is a form; a filtered library is not kept. */
export const opensOffline = ({ pathname, search }: { pathname: string; search: string }) =>
	(pathname === '/meals' && !search) ||
	/^\/(plan|requests)$/.test(pathname) ||
	/^\/meals\/(?!new$|__data\.json$)[^/]+$/.test(pathname) ||
	/^\/sources\/(books|websites)\/[^/]+$/.test(pathname);

/** Pages reloaded on focus: never one with a form, and not the random /surprise. */
export const refreshesOnFocus = ({ pathname }: { pathname: string }) =>
	opensOffline({ pathname, search: '' }) || /^\/(tags|sources|stats|plan\/[^/]+)$/.test(pathname);

export const filesOf = (build: string) => `static-${build}`;
