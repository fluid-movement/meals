// Pure normalizers shared by meals, tags and import. Used for duplicate detection and lookup,
// never for display.

const GERMAN_FOLDING: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };

/**
 * Folds German text for lookup, dedupe, search and ordering: lowercase, trim, collapse whitespace,
 * ä->ae, ö->oe, ü->ue, ß->ss, then strip any remaining diacritics ("Crème Brûlée" ->
 * "creme brulee"). Stored `*_normalized` columns and every search query go through this, so
 * "Spätzle" and "Spaetzle" are the same word (Postgres `unaccent` is not used: it maps ä->a).
 *
 * Sorting a long run of combining marks takes `normalize` quadratic time, so a joiner breaks it up
 * every 30 marks, as in Unicode's stream-safe format (UAX #15). It is stripped with the marks.
 */
export const normalizeName = (value: string) => fold(value, /[äöüß]/g);

/**
 * Like `normalizeName`, but ä->a, ö->o, ü->u, for a text typed without the dots: "Spätzle" is
 * "spatzle". Only to find text, never stored.
 */
export const foldWithoutDots = (value: string) => fold(value, /ß/g);

function fold(value: string, german: RegExp): string {
	return value
		.replace(/\p{M}{30}/gu, '$&\u034f')
		.normalize('NFC')
		.toLowerCase()
		.trim()
		.replace(/\s+/g, ' ')
		.replace(german, (ch) => GERMAN_FOLDING[ch])
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.normalize('NFC');
}

/** Query parameters that only track the visitor and never change the page. */
const TRACKING_PARAMS = new Set([
	'fbclid',
	'gclid',
	'gclsrc',
	'dclid',
	'gbraid',
	'wbraid',
	'msclkid',
	'yclid',
	'twclid',
	'ttclid',
	'li_fat_id',
	'igshid',
	'mc_cid',
	'mc_eid',
	'mkt_tok',
	'_ga',
	'_gl',
	'_hsenc',
	'_hsmi',
	'vero_id',
	'oly_anon_id',
	'oly_enc_id',
	'wickedid',
	'rb_clickid',
	's_cid'
]);

function isTrackingParam(key: string): boolean {
	const lower = key.toLowerCase();
	return lower.startsWith('utm_') || TRACKING_PARAMS.has(lower);
}

/**
 * Canonical form of a URL for duplicate detection: lowercase host without "www.", tracking
 * parameters (utm_* and click ids) removed, no trailing slash. Unparseable input is returned
 * trimmed, unchanged otherwise.
 */
export function normalizeUrl(value: string): string {
	const trimmed = value.trim();
	let url: URL;
	try {
		url = new URL(trimmed);
	} catch {
		return trimmed;
	}
	const host = url.host.toLowerCase().replace(/^www\./, '');
	for (const key of [...url.searchParams.keys()]) {
		if (isTrackingParam(key)) url.searchParams.delete(key);
	}
	const path = url.pathname.replace(/\/+$/, '');
	const search = url.searchParams.size > 0 ? `?${url.searchParams.toString()}` : '';
	return `${url.protocol}//${host}${path}${search}${url.hash}`;
}

/** The website of a link that went through `normalizeUrl`: its host with a port, if it has one. */
export const hostOf = (normalizedUrl: string): string | undefined =>
	/^[^/?#]*:\/\/([^/?#]+)/.exec(normalizedUrl)?.[1];
