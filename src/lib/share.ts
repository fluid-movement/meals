// Shared links: the Android share target (/share) and the paste-URL button of the new-meal form.

const HTTP_URL = /https?:\/\/[^\s<>"'`]+/i;
/** Punctuation that usually ends the sentence around a link rather than the link itself. */
const TRAILING_PUNCTUATION = /[.,;:!?)\]}»“”'"]+$/;

/** The first http(s) URL in the given texts, in order, or null. */
export function firstHttpUrl(...texts: Array<string | null | undefined>): string | null {
	for (const text of texts) {
		const match = text ? HTTP_URL.exec(text) : null;
		if (!match) continue;
		const candidate = match[0].replace(TRAILING_PUNCTUATION, '');
		try {
			const parsed = new URL(candidate);
			if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return candidate;
		} catch {
			// Not a valid URL; keep looking.
		}
	}
	return null;
}

/** Where /share sends the user: a new meal prefilled with the first shared URL. */
export function shareTarget(params: URLSearchParams): string {
	const url = firstHttpUrl(params.get('url'), params.get('text'));
	return url ? `/meals/new?url=${encodeURIComponent(url)}` : '/meals/new';
}
