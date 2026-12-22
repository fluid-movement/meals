// URL metadata for the new-meal form: fetches a recipe page server-side (SSRF-hardened) and reads
// name, image, times and tag suggestions from JSON-LD, then OpenGraph, then <title>.
//
// SSRF rules: http/https on ports 80/443 only; the host is checked after URL parsing, which turns
// decimal, octal, hex and short IPv4 forms into dotted form; a name is resolved and every address
// is checked; the connection then goes to the checked address (PinnedAgent's connect.lookup), so
// DNS rebinding cannot swap the target. Redirects are followed manually (at most 5), each hop
// validated the same way.
//
// The page itself never goes through the HTML parser, which is quadratic in the nesting depth:
// scanPage finds the few elements needed in linear time, and only short pieces are parsed.
import { lookup as dnsLookup } from 'node:dns/promises';
import { BlockList, isIP, type LookupFunction } from 'node:net';
import { parse as parseHtml } from 'node-html-parser';
import { Agent, fetch as undiciFetch, type Dispatcher } from 'undici';
import { normalizeName } from '#lib/normalize.ts';

export const MAX_REDIRECTS = 5;
export const MAX_BODY_BYTES = 2 * 1024 * 1024;
export const FETCH_TIMEOUT_MS = 8000;
const ALLOWED_PORTS = new Set([80, 443]);
const HTML_TYPES = new Set(['text/html', 'application/xhtml+xml']);
const USER_AGENT =
	'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MAX_SUGGESTIONS = 10;
const MAX_TAG_LENGTH = 40;
/** Entries read from one list, and from one comma-separated text. */
const MAX_ENTRIES = 100;
/** Longest tag handed to the HTML parser, and how far into a page its charset is looked for. */
const MAX_PIECE = 4096;

// ---- address checks (pure) ----

function blockList(...ranges: string[]): BlockList {
	const list = new BlockList();
	for (const range of ranges.flatMap((line) => line.split(' '))) {
		const [network, prefix] = range.split('/');
		list.addSubnet(network, Number(prefix), isIP(network) === 6 ? 'ipv6' : 'ipv4');
	}
	return list;
}

const BLOCKED = blockList(
	'0.0.0.0/8 127.0.0.0/8', // this network, loopback
	'10.0.0.0/8 172.16.0.0/12 192.168.0.0/16', // private
	'100.64.0.0/10 169.254.0.0/16', // carrier-grade NAT, link-local
	'192.0.2.0/24 198.51.100.0/24 203.0.113.0/24 2001:db8::/32', // documentation
	'192.0.0.0/24 192.88.99.0/24 198.18.0.0/15', // protocol assignments, 6to4 relay, benchmarking
	'224.0.0.0/4 240.0.0.0/4', // multicast, reserved
	'2001::/32 2002::/16' // Teredo, 6to4
);
const GLOBAL_V6 = blockList('2000::/3');

/**
 * True only for a public unicast address. IPv6 must be global unicast, which excludes loopback,
 * unique-local, link-local, multicast and every IPv4-in-IPv6 form (also of a public IPv4).
 */
export function isAllowedAddress(ip: string): boolean {
	const family = isIP(ip);
	if (family === 4) return !BLOCKED.check(ip, 'ipv4');
	return family === 6 && GLOBAL_V6.check(ip, 'ipv6') && !BLOCKED.check(ip, 'ipv6');
}

export type FetchFailure =
	| 'invalid_url'
	| 'blocked'
	| 'timeout'
	| 'not_html'
	| 'too_large'
	| 'http_error'
	| 'too_many_redirects'
	| 'fetch_failed';

class FetchError extends Error {
	constructor(readonly reason: FetchFailure) {
		super(reason);
	}
}

/**
 * Checks scheme, port, user info and host of a URL, which may be relative to a base. Returns the
 * parsed URL and, for an IP literal, the address to connect to.
 */
export function checkUrl(
	input: string,
	base?: URL
): { ok: true; url: URL; literal?: string } | { ok: false; reason: 'invalid_url' | 'blocked' } {
	let url: URL;
	try {
		url = new URL(input, base);
	} catch {
		return { ok: false, reason: 'invalid_url' };
	}
	if (url.protocol !== 'http:' && url.protocol !== 'https:') {
		return { ok: false, reason: 'invalid_url' };
	}
	const port = url.port === '' ? (url.protocol === 'https:' ? 443 : 80) : Number(url.port);
	if (!ALLOWED_PORTS.has(port)) return { ok: false, reason: 'blocked' };
	if (url.username || url.password) return { ok: false, reason: 'blocked' };
	const host = url.hostname.replace(/^\[|\]$/g, '');
	if (!isIP(host)) return { ok: true, url };
	return isAllowedAddress(host)
		? { ok: true, url, literal: host }
		: { ok: false, reason: 'blocked' };
}

// ---- pinned connection ----

/** A connect.lookup that ignores the hostname and always answers with the vetted address. */
export function pinnedLookup(address: string, family: 4 | 6): LookupFunction {
	return (_hostname, options, callback) => {
		if (options?.all) callback(null, [{ address, family }]);
		else callback(null, address, family);
	};
}

/** An undici Agent that connects only to the given, already checked address. */
export class PinnedAgent extends Agent {
	constructor(
		readonly address: string,
		readonly family: 4 | 6
	) {
		super({ connect: { lookup: pinnedLookup(address, family) } });
	}
}

// ---- fetching ----

export type LookupResult = { address: string; family: number };
export type Lookup = (hostname: string) => Promise<LookupResult[]>;
export type FetchInit = {
	dispatcher: Dispatcher;
	redirect: 'manual';
	headers: Record<string, string>;
	signal: AbortSignal;
};
export type Fetch = (url: string, init: FetchInit) => Promise<Response>;

const defaultLookup: Lookup = (hostname) => dnsLookup(hostname, { all: true, verbatim: true });
const defaultFetch: Fetch = (url, init) => undiciFetch(url, init) as unknown as Promise<Response>;

/** Resolves a hostname and returns one address to connect to, if every resolved one is allowed. */
async function vetHost(hostname: string, lookup: Lookup): Promise<LookupResult> {
	let results: LookupResult[];
	try {
		results = await lookup(hostname);
	} catch {
		throw new FetchError('fetch_failed');
	}
	if (results.length === 0) throw new FetchError('fetch_failed');
	if (!results.every((r) => isAllowedAddress(r.address))) throw new FetchError('blocked');
	return results[0];
}

/** Reads the body, stopping as soon as it exceeds the cap. */
async function readCapped(response: Response, limit: number): Promise<Buffer> {
	const declared = Number(response.headers.get('content-length'));
	if (declared > limit) throw new FetchError('too_large');
	if (!response.body) return Buffer.alloc(0);
	const reader = response.body.getReader();
	const chunks: Uint8Array[] = [];
	let size = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		size += value.byteLength;
		if (size > limit) {
			await reader.cancel().catch(() => {});
			throw new FetchError('too_large');
		}
		chunks.push(value);
	}
	return Buffer.concat(chunks);
}

/** Decodes a page with the charset of its header, else of its <meta>, else as UTF-8. */
function decodePage(body: Buffer, contentType: string): string {
	const declared =
		/charset\s*=\s*["']?([^\s"';]+)/i.exec(contentType) ??
		/<meta\s[^>]*?charset\s*=\s*["']?([^\s"';/>]+)/i.exec(body.toString('latin1', 0, MAX_PIECE));
	try {
		return new TextDecoder(declared?.[1]).decode(body);
	} catch {
		return new TextDecoder().decode(body); // unknown charset name
	}
}

function rejectAfter(signal: AbortSignal): Promise<never> {
	return new Promise((_, reject) => {
		const fail = () => reject(new FetchError('timeout'));
		if (signal.aborted) fail();
		else signal.addEventListener('abort', fail, { once: true });
	});
}

export type FetchOptions = { lookup?: Lookup; fetch?: Fetch; timeoutMs?: number };

/** Fetches an HTML page with all SSRF rules applied. Returns the HTML and the final URL. */
export async function fetchHtml(
	input: string,
	options: FetchOptions = {}
): Promise<{ ok: true; html: string; url: string } | { ok: false; reason: FetchFailure }> {
	const lookup = options.lookup ?? defaultLookup;
	const doFetch = options.fetch ?? defaultFetch;
	const signal = AbortSignal.timeout(options.timeoutMs ?? FETCH_TIMEOUT_MS);
	const timeout = rejectAfter(signal);
	timeout.catch(() => {});

	const run = async () => {
		let current = input;
		let base: URL | undefined;
		for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
			const checked = checkUrl(current, base);
			if (!checked.ok) throw new FetchError(checked.reason);
			const target = checked.literal
				? { address: checked.literal, family: isIP(checked.literal) }
				: await vetHost(checked.url.hostname, lookup);
			const agent = new PinnedAgent(target.address, target.family === 6 ? 6 : 4);
			try {
				const response = await doFetch(checked.url.href, {
					dispatcher: agent,
					redirect: 'manual',
					signal,
					headers: {
						'user-agent': USER_AGENT,
						accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
						'accept-language': 'de-DE,de;q=0.9,en;q=0.8'
					}
				});
				const redirected = response.status >= 300 && response.status < 400;
				const contentType = response.headers.get('content-type') ?? '';
				const isHtml = HTML_TYPES.has(contentType.split(';')[0].trim().toLowerCase());
				if (redirected || !response.ok || !isHtml) await response.body?.cancel().catch(() => {});
				if (redirected) {
					const location = response.headers.get('location');
					if (!location) throw new FetchError('http_error');
					current = location;
					base = checked.url;
					continue;
				}
				if (!response.ok) throw new FetchError('http_error');
				if (!isHtml) throw new FetchError('not_html');
				const html = decodePage(await readCapped(response, MAX_BODY_BYTES), contentType);
				return { html, url: checked.url.href };
			} finally {
				agent.destroy().catch(() => {});
			}
		}
		throw new FetchError('too_many_redirects');
	};

	try {
		const result = await Promise.race([run(), timeout]);
		return { ok: true, ...result };
	} catch (err) {
		if (err instanceof FetchError) return { ok: false, reason: err.reason };
		if (signal.aborted) return { ok: false, reason: 'timeout' };
		return { ok: false, reason: 'fetch_failed' };
	}
}

// ---- parsing (pure) ----

export type PageMetadata = {
	name?: string;
	/** External https URL; non-https images are dropped. */
	image?: string;
	prepMinutes?: number;
	cookMinutes?: number;
	totalMinutes?: number;
	/** recipeCuisine, recipeCategory and keywords: suggestions only, never created automatically. */
	tags: string[];
};

/** Minutes per year, month, week, day, hour, minute and second. */
const DURATION_UNITS = [525600, 43200, 10080, 1440, 60, 1, 1 / 60];
const DURATION =
	/^P(?!$)(?:([\d.,]+)Y)?(?:([\d.,]+)M)?(?:([\d.,]+)W)?(?:([\d.,]+)D)?(?:T(?!$)(?:([\d.,]+)H)?(?:([\d.,]+)M)?(?:([\d.,]+)S)?)?$/i;

/** ISO 8601 duration (P1DT2H30M, PT1.5H, PT90M) in whole minutes; undefined if unparseable or 0. */
export function durationToMinutes(value: unknown): number | undefined {
	const match = typeof value === 'string' && DURATION.exec(value.trim());
	if (!match) return undefined;
	const minutes = DURATION_UNITS.reduce(
		(sum, unit, i) => sum + Number((match[i + 1] ?? '0').replace(',', '.')) * unit,
		0
	);
	return Math.round(minutes) || undefined;
}

type JsonNode = Record<string, unknown>;

const isNode = (v: unknown): v is JsonNode =>
	typeof v === 'object' && v !== null && !Array.isArray(v);

function isRecipe(node: JsonNode): boolean {
	const type = node['@type'];
	const types = Array.isArray(type) ? type : [type];
	return types.some((t) => typeof t === 'string' && (t === 'Recipe' || /[/:#]Recipe$/.test(t)));
}

/**
 * Drops tags, decodes HTML entities and collapses whitespace. The HTML parser only gets plain text
 * here, since a name can hold nested tags too.
 */
function cleanText(value: unknown): string | undefined {
	if (typeof value !== 'string') return undefined;
	const plain = value.replace(/<[a-z/!][^<>]*>/gi, '').replaceAll('<', '&lt;');
	return parseHtml(plain).text.replace(/\s+/g, ' ').trim() || undefined;
}

function httpsImage(value: unknown, base: string): string | undefined {
	if (typeof value !== 'string' || !value.trim()) return undefined;
	try {
		const url = new URL(value.trim(), base);
		return url.protocol === 'https:' ? url.href : undefined;
	} catch {
		return undefined;
	}
}

/** First https URL from a JSON-LD image: string, ImageObject, or an array of either. */
function jsonLdImage(value: unknown, base: string): string | undefined {
	for (const item of (Array.isArray(value) ? value : [value]) as unknown[]) {
		const candidate = isNode(item) ? (item.url ?? item.contentUrl) : item;
		const url = httpsImage(candidate, base);
		if (url) return url;
	}
	return undefined;
}

/** The comma-separated entries of a text, a named object, or an array of either. */
function textList(value: unknown): string[] {
	const items = (Array.isArray(value) ? value : [value]).slice(0, MAX_ENTRIES);
	return items.flatMap(
		(item) => cleanText(isNode(item) ? item.name : item)?.split(',', MAX_ENTRIES) ?? []
	);
}

function suggestTags(recipe: JsonNode): string[] {
	const candidates = [recipe.recipeCuisine, recipe.recipeCategory, recipe.keywords];
	const seen = new Set<string>();
	const out: string[] = [];
	for (const raw of candidates.flatMap(textList)) {
		const name = raw.trim();
		// Before normalizeName, which is quadratic on long runs of combining marks.
		if (name.length > MAX_TAG_LENGTH) continue;
		const key = normalizeName(name);
		if (!key || seen.has(key)) continue;
		seen.add(key);
		out.push(name);
		if (out.length >= MAX_SUGGESTIONS) break;
	}
	return out;
}

/**
 * JSON of a script block. Tolerates raw line breaks in strings and whatever surrounds the outermost
 * brackets: an HTML comment, CDATA markers, a trailing semicolon.
 */
function parseJsonLd(raw: string): unknown {
	const text = raw
		.replace(/\p{Cc}+/gu, ' ')
		.replace('<![CDATA[', '')
		.replace(']]>', '');
	const end = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']')) + 1;
	try {
		return JSON.parse(text.slice(Math.max(text.search(/[[{]/), 0), end));
	} catch {
		return undefined;
	}
}

/** The Recipe closest to the top of the given JSON-LD documents, at any depth (breadth-first). */
function findRecipe(documents: unknown[]): JsonNode | undefined {
	const queue = [...documents];
	for (const value of queue) {
		if (isNode(value) && isRecipe(value)) return value;
		if (typeof value !== 'object' || value === null) continue;
		for (const child of Object.values(value)) queue.push(child);
	}
	return undefined;
}

/** End of the tag whose attributes start at `from` (a quoted value may hold ">"), or -1. */
function tagEnd(html: string, from: number): number {
	const token = /=\s*(["'])|>/g;
	token.lastIndex = from;
	for (let match = token.exec(html); match; match = token.exec(html)) {
		if (!match[1]) return token.lastIndex;
		const close = html.indexOf(match[1], token.lastIndex);
		if (close < 0) return -1;
		token.lastIndex = close + 1;
	}
	return -1;
}

/** Elements whose content is text up to their closing tag, never markup. */
const RAW_TEXT = new Set('script style title textarea iframe xmp noembed noframes'.split(' '));

/**
 * Collects JSON-LD blocks, OpenGraph and Twitter <meta> values and the first <title> in one forward
 * pass. Every tag is stepped over as a whole, so markup inside an attribute value is not mistaken
 * for an element. As in a browser, an element or comment that never ends swallows the rest of the page.
 */
function scanPage(html: string) {
	const jsonLd: unknown[] = [];
	const meta = new Map<string, string>();
	let title: string | undefined;
	const open = /<!--|<([a-z][^\s/>]*)/gi;
	for (let match = open.exec(html); match; match = open.exec(html)) {
		const name = match[1]?.toLowerCase();
		// "<!-->" is a complete comment, so its end is searched from the first dash.
		const start = name ? tagEnd(html, open.lastIndex) : match.index + 2;
		if (start < 0) break;
		open.lastIndex = start;
		if (name && name !== 'meta' && !RAW_TEXT.has(name)) continue;
		const tag = html.slice(match.index, start);
		let content = '';
		if (name !== 'meta' && !tag.endsWith('/>')) {
			const closing = name ? new RegExp(`</${name}[\\s/>]`, 'gi') : /-->/g;
			closing.lastIndex = start;
			const close = closing.exec(html);
			if (!close) break;
			content = html.slice(start, close.index);
			open.lastIndex = closing.lastIndex;
		}
		if (name === 'title') title ||= content;
		// Cheap filter before parsing; "&" because any of these may be written with entities.
		if (!name || tag.length > MAX_PIECE || !/ld\+json|og:|twitter:|&/i.test(tag)) continue;
		const element = parseHtml(tag).querySelector(name);
		if (name === 'meta') {
			const key = element?.getAttribute('property') ?? element?.getAttribute('name');
			const value = element?.getAttribute('content')?.trim();
			if (key && value && !meta.has(key)) meta.set(key, value);
		} else if (name === 'script') {
			const type = element?.getAttribute('type')?.split(';')[0].trim().toLowerCase();
			if (type === 'application/ld+json') jsonLd.push(parseJsonLd(content));
		}
	}
	return { jsonLd, meta, title };
}

/** Reads metadata from HTML: JSON-LD Recipe first, then OpenGraph, then <title>. */
export function parseMetadata(html: string, baseUrl: string): PageMetadata {
	const { jsonLd, meta, title } = scanPage(html);
	const firstMeta = (...keys: string[]) => keys.map((key) => meta.get(key)).find(Boolean);
	const recipe = findRecipe(jsonLd);
	const result: PageMetadata = { tags: [] };

	if (recipe) {
		result.name = cleanText(recipe.name);
		result.image = jsonLdImage(recipe.image, baseUrl);
		result.prepMinutes = durationToMinutes(recipe.prepTime);
		result.cookMinutes = durationToMinutes(recipe.cookTime);
		result.totalMinutes = durationToMinutes(recipe.totalTime);
		result.tags = suggestTags(recipe);
	}

	result.name ??= cleanText(firstMeta('og:title', 'twitter:title'));
	result.image ??= httpsImage(
		firstMeta('og:image:secure_url', 'og:image', 'og:image:url', 'twitter:image'),
		baseUrl
	);
	result.name ??= cleanText(title);

	for (const key of Object.keys(result) as (keyof PageMetadata)[]) {
		if (result[key] === undefined) delete result[key];
	}
	return result;
}

/** Fetches a page and reads its metadata. Any failure is reported, never thrown. */
export async function fetchMetadata(
	url: string,
	options: FetchOptions = {}
): Promise<
	{ ok: true; metadata: PageMetadata } | { ok: false; reason: FetchFailure | 'parse_error' }
> {
	const page = await fetchHtml(url, options);
	if (!page.ok) return page;
	try {
		return { ok: true, metadata: parseMetadata(page.html, page.url) };
	} catch {
		return { ok: false, reason: 'parse_error' };
	}
}
