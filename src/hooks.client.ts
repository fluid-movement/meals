import type { HandleClientError } from '@sveltejs/kit/hooks';

// Marks errors without an answer from a server, see actionErrorMessage. Status and message stay
// SvelteKit's, so the error page is unaffected.
export const handleError = (({ kind, error }) => {
	if (kind !== 'unknown') return;
	console.error(error);
	// A SyntaxError is an answer that could not be parsed.
	if (!(error instanceof SyntaxError)) return { noAnswer: true };
}) satisfies HandleClientError;
