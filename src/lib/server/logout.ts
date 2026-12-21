/**
 * Clear-Site-Data for the logout response: drops the HTTP cache and site storage (service worker
 * caches and registration included), so no cached household data outlives the session. The app
 * also tells the service worker to clear its data caches, for browsers that ignore this header.
 */
export const CLEAR_SITE_DATA = '"cache", "storage"';

/** The logout response: a 303 to /login that clears cached site data. */
export function logoutResponse(): Response {
	return new Response(null, {
		status: 303,
		headers: { location: '/login', 'clear-site-data': CLEAR_SITE_DATA }
	});
}
