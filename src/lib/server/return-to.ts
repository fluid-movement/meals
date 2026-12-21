/** Query parameter on /login that carries the path to return to after signing in. */
export const RETURN_TO_PARAM = 'redirectTo';

/**
 * Returns `value` when it is a same-origin relative path (exactly one leading '/'), else '/'.
 * Rejects protocol-relative ('//evil.com'), backslash tricks ('/\evil.com'), absolute URLs
 * and anything containing control characters, which browsers strip before resolving.
 */
export function safeReturnTo(value: string | null | undefined): string {
	if (!value || value[0] !== '/') return '/';
	if (value[1] === '/' || value[1] === '\\') return '/';
	// eslint-disable-next-line no-control-regex -- control characters are exactly what we reject
	if (/[\u0000-\u001f\u007f\\]/.test(value)) return '/';
	// Final guard: resolving against a dummy origin must not leave it.
	try {
		const base = 'http://return-to.invalid';
		if (new URL(value, base).origin !== base) return '/';
	} catch {
		return '/';
	}
	return value;
}

/** The /login URL that sends the user back to `url` (path and query) after signing in. */
export function loginUrl(url: URL): string {
	const target = url.pathname + url.search;
	if (target === '/') return '/login';
	return `/login?${RETURN_TO_PARAM}=${encodeURIComponent(target)}`;
}
