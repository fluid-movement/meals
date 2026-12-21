// URL metadata for the new-meal form: fetches a recipe page server-side (SSRF-hardened) and reads
// name, image, times and tag suggestions from JSON-LD, then OpenGraph, then <title>.
//
// SSRF rules: http/https on ports 80/443 only; non-canonical IPv4 literals (decimal, octal, hex)
// are rejected; the host is resolved and every address is checked; the connection then goes to
// the checked address (PinnedAgent's connect.lookup), so DNS rebinding cannot swap the target.
// Redirects are followed manually (at most 5), each hop validated the same way.
import { lookup as dnsLookup } from 'node:dns/promises';
import { isIP, type LookupFunction } from 'node:net';
import { parse as parseHtml, type HTMLElement } from 'node-html-parser';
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

// ---- address checks (pure) ----

/** Strict dotted-decimal IPv4: four parts 0-255, no leading zeros. */
function parseIPv4(ip: string): number[] | undefined {
	const parts = ip.split('.');
	if (parts.length !== 4) return undefined;
	const out: number[] = [];
	for (const part of parts) {
		if (!/^(0|[1-9][0-9]{0,2})$/.test(part)) return undefined;
		const n = Number(part);
		if (n > 255) return undefined;
		out.push(n);
	}
	return out;
}

/** IPv6 (optionally with an embedded IPv4 tail) as eight 16-bit groups, or undefined. */
function parseIPv6(ip: string): number[] | undefined {
	let text = ip.toLowerCase();
	if (text.includes('%')) return undefined; // zone ids never name a public host
	const lastColon = text.lastIndexOf(':');
	if (lastColon < 0) return undefined;
	let tail: number[] = [];
	const last = text.slice(lastColon + 1);
	if (last.includes('.')) {
		const v4 = parseIPv4(last);
		if (!v4) return undefined;
		tail = [(v4[0] << 8) | v4[1], (v4[2] << 8) | v4[3]];
		text = text.slice(0, lastColon + 1);
		if (!text.endsWith('::')) text = text.slice(0, -1);
	}
	const halves = text.split('::');
	if (halves.length > 2) return undefined;
	const toGroups = (s: string) => (s === '' ? [] : s.split(':'));
	const head = toGroups(halves[0]);
	const rest = halves.length === 2 ? toGroups(halves[1]) : [];
	const explicit = head.length + rest.length + tail.length;
	if (halves.length === 1 ? explicit !== 8 : explicit > 7) return undefined;
	const parseGroup = (g: string) => (/^[0-9a-f]{1,4}$/.test(g) ? parseInt(g, 16) : NaN);
	const groups = [
		...head.map(parseGroup),
		...(halves.length === 2 ? new Array<number>(8 - explicit).fill(0) : []),
		...rest.map(parseGroup),
		...tail
	];
	if (groups.length !== 8 || groups.some((g) => Number.isNaN(g))) return undefined;
	return groups;
}

const inV4 = (ip: number[], base: number[], bits: number) => {
	const value = (a: number[]) => ((a[0] << 24) | (a[1] << 16) | (a[2] << 8) | a[3]) >>> 0;
	const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
	return (value(ip) & mask) >>> 0 === (value(base) & mask) >>> 0;
};

/** Loopback, private, link-local, CGNAT, "this network", documentation, multicast, reserved. */
const BLOCKED_V4: [number[], number][] = [
	[[0, 0, 0, 0], 8],
	[[10, 0, 0, 0], 8],
	[[100, 64, 0, 0], 10],
	[[127, 0, 0, 0], 8],
	[[169, 254, 0, 0], 16],
	[[172, 16, 0, 0], 12],
	[[192, 0, 0, 0], 24],
	[[192, 0, 2, 0], 24],
	[[192, 88, 99, 0], 24],
	[[192, 168, 0, 0], 16],
	[[198, 18, 0, 0], 15],
	[[198, 51, 100, 0], 24],
	[[203, 0, 113, 0], 24],
	[[224, 0, 0, 0], 4],
	[[240, 0, 0, 0], 4]
];

function isAllowedV4(ip: number[]): boolean {
	return !BLOCKED_V4.some(([base, bits]) => inV4(ip, base, bits));
}

/**
 * True only for a public unicast address. IPv4-mapped (::ffff:a.b.c.d), IPv4-compatible
 * (::a.b.c.d) and NAT64 (64:ff9b::/96) addresses are checked as the IPv4 address they carry.
 * IPv6 must be global unicast (2000::/3), minus documentation, 6to4 and Teredo ranges; this
 * excludes ::, ::1, fc00::/7, fe80::/10 and ff00::/8.
 */
export function isAllowedAddress(ip: string): boolean {
	const v4 = parseIPv4(ip);
	if (v4) return isAllowedV4(v4);
	const g = parseIPv6(ip);
	if (!g) return false;
	const embedded = [g[6] >> 8, g[6] & 0xff, g[7] >> 8, g[7] & 0xff];
	const firstFiveZero = g.slice(0, 5).every((x) => x === 0);
	if (firstFiveZero && (g[5] === 0xffff || g[5] === 0)) {
		// ::ffff:a.b.c.d and ::a.b.c.d (this also covers :: and ::1, which map into 0.0.0.0/8).
		return isAllowedV4(embedded);
	}
	if (g[0] === 0x64 && g[1] === 0xff9b && g.slice(2, 6).every((x) => x === 0)) {
		return isAllowedV4(embedded);
	}
	if ((g[0] & 0xe000) !== 0x2000) return false; // not 2000::/3
	if (g[0] === 0x2001 && g[1] === 0x0db8) return false; // documentation
	if (g[0] === 0x2001 && g[1] === 0) return false; // Teredo
	if (g[0] === 0x2002) return false; // 6to4
	return true;
}

export type HostLiteral =
	| { kind: 'ipv4'; address: string }
	| { kind: 'ipv6'; address: string }
	| { kind: 'name'; name: string }
	| { kind: 'invalid' };

/** Labels made only of digits or 0x-hex: the WHATWG URL parser would read them as an IPv4. */
const NUMERIC_HOST = /^(0x[0-9a-f]*|[0-9]+)(\.(0x[0-9a-f]*|[0-9]+))*\.?$/i;

/**
 * Classifies a raw host as written in the URL (before the URL parser normalizes it). Numeric
 * hosts must be canonical dotted-decimal IPv4: decimal (2130706433), octal (0177.0.0.1), hex
 * (0x7f.0.0.1) and short forms (127.1) are invalid. Percent-encoded hosts are invalid too.
 */
export function parseHostLiteral(host: string): HostLiteral {
	const h = host.trim().toLowerCase();
	if (h === '' || h.includes('%')) return { kind: 'invalid' };
	if (h.startsWith('[')) {
		if (!h.endsWith(']')) return { kind: 'invalid' };
		const inner = h.slice(1, -1);
		return parseIPv6(inner) ? { kind: 'ipv6', address: inner } : { kind: 'invalid' };
	}
	if (NUMERIC_HOST.test(h)) {
		return parseIPv4(h) ? { kind: 'ipv4', address: h } : { kind: 'invalid' };
	}
	if (!/^[^\s/\\?#@:[\]]+$/u.test(h)) return { kind: 'invalid' };
	return { kind: 'name', name: h };
}

/** The host exactly as written in an absolute http(s) URL string, or undefined. */
function rawHostOf(url: string): string | undefined {
	const match = /^[a-z][a-z0-9+.-]*:\/\/(?:[^@/?#\\]*@)?(\[[^\]]*\]|[^:/?#\\]*)/i.exec(url.trim());
	return match?.[1];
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
 * Checks scheme, port and the raw host of a URL string. Returns the parsed URL and, for an IP
 * literal, the address to connect to.
 */
export function checkUrl(
	input: string
): { ok: true; url: URL; literal?: string } | { ok: false; reason: 'invalid_url' | 'blocked' } {
	let url: URL;
	try {
		url = new URL(input);
	} catch {
		return { ok: false, reason: 'invalid_url' };
	}
	if (url.protocol !== 'http:' && url.protocol !== 'https:') {
		return { ok: false, reason: 'invalid_url' };
	}
	const port = url.port === '' ? (url.protocol === 'https:' ? 443 : 80) : Number(url.port);
	if (!ALLOWED_PORTS.has(port)) return { ok: false, reason: 'blocked' };
	if (url.username || url.password) return { ok: false, reason: 'blocked' };
	const raw = rawHostOf(input);
	if (raw === undefined) return { ok: false, reason: 'invalid_url' };
	const literal = parseHostLiteral(raw);
	if (literal.kind === 'invalid') return { ok: false, reason: 'blocked' };
	if (literal.kind === 'name') return { ok: true, url };
	if (!isAllowedAddress(literal.address)) return { ok: false, reason: 'blocked' };
	return { ok: true, url, literal: literal.address };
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

/** Reads the body as text, stopping as soon as it exceeds the cap. */
async function readCapped(response: Response, limit: number): Promise<string> {
	const declared = Number(response.headers.get('content-length'));
	if (declared > limit) throw new FetchError('too_large');
	if (!response.body) return '';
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
	return new TextDecoder().decode(Buffer.concat(chunks));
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
		for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
			const checked = checkUrl(current);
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
				if (response.status >= 300 && response.status < 400) {
					const location = response.headers.get('location');
					await response.body?.cancel().catch(() => {});
					if (!location) throw new FetchError('http_error');
					let next: URL;
					try {
						next = new URL(location, checked.url);
					} catch {
						throw new FetchError('invalid_url');
					}
					// A relative Location keeps the checked host; an absolute one is checked as written.
					current = /^[a-z][a-z0-9+.-]*:\/\//i.test(location.trim()) ? location.trim() : next.href;
					continue;
				}
				if (!response.ok) {
					await response.body?.cancel().catch(() => {});
					throw new FetchError('http_error');
				}
				const type = (response.headers.get('content-type') ?? '')
					.split(';')[0]
					.trim()
					.toLowerCase();
				if (!HTML_TYPES.has(type)) {
					await response.body?.cancel().catch(() => {});
					throw new FetchError('not_html');
				}
				const html = await readCapped(response, MAX_BODY_BYTES);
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

/** ISO 8601 duration (P1DT2H30M, PT1.5H, PT90M) in whole minutes; undefined if unparseable or 0. */
export function durationToMinutes(value: unknown): number | undefined {
	if (typeof value !== 'string') return undefined;
	const match =
		/^P(?:(\d+(?:[.,]\d+)?)D)?(?:T(?:(\d+(?:[.,]\d+)?)H)?(?:(\d+(?:[.,]\d+)?)M)?(?:(\d+(?:[.,]\d+)?)S)?)?$/i.exec(
			value.trim()
		);
	if (!match || value.trim().toUpperCase() === 'P' || /T$/i.test(value.trim())) return undefined;
	const num = (s: string | undefined) => (s ? Number(s.replace(',', '.')) : 0);
	const minutes = Math.round(
		num(match[1]) * 1440 + num(match[2]) * 60 + num(match[3]) + num(match[4]) / 60
	);
	return minutes > 0 ? minutes : undefined;
}

type JsonNode = Record<string, unknown>;

const isNode = (v: unknown): v is JsonNode =>
	typeof v === 'object' && v !== null && !Array.isArray(v);

/** All objects of a JSON-LD document: arrays and @graph are flattened. */
function flattenJsonLd(value: unknown, out: JsonNode[] = []): JsonNode[] {
	if (Array.isArray(value)) {
		for (const item of value) flattenJsonLd(item, out);
	} else if (isNode(value)) {
		out.push(value);
		if (value['@graph'] !== undefined) flattenJsonLd(value['@graph'], out);
	}
	return out;
}

function isRecipe(node: JsonNode): boolean {
	const type = node['@type'];
	const types = Array.isArray(type) ? type : [type];
	return types.some((t) => typeof t === 'string' && (t === 'Recipe' || /[/:#]Recipe$/.test(t)));
}

/** Decodes HTML entities and collapses whitespace. */
function cleanText(value: unknown): string | undefined {
	if (typeof value !== 'string') return undefined;
	const text = parseHtml(value).text.replace(/\s+/g, ' ').trim();
	return text || undefined;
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

function textList(value: unknown, splitCommas: boolean): string[] {
	const items = Array.isArray(value) ? value : [value];
	const out: string[] = [];
	for (const item of items) {
		const text = cleanText(isNode(item) ? item.name : item);
		if (!text) continue;
		out.push(...(splitCommas ? text.split(',') : [text]));
	}
	return out;
}

function suggestTags(recipe: JsonNode): string[] {
	const candidates = [
		...textList(recipe.recipeCuisine, true),
		...textList(recipe.recipeCategory, true),
		...textList(recipe.keywords, true)
	];
	const seen = new Set<string>();
	const out: string[] = [];
	for (const raw of candidates) {
		const name = raw.trim().replace(/\s+/g, ' ');
		const key = normalizeName(name);
		if (!key || name.length > MAX_TAG_LENGTH || seen.has(key)) continue;
		seen.add(key);
		out.push(name);
		if (out.length >= MAX_SUGGESTIONS) break;
	}
	return out;
}

function findRecipe(root: HTMLElement): JsonNode | undefined {
	for (const script of root.querySelectorAll('script[type="application/ld+json"]')) {
		let data: unknown;
		try {
			data = JSON.parse(script.rawText);
		} catch {
			continue;
		}
		const recipe = flattenJsonLd(data).find(isRecipe);
		if (recipe) return recipe;
	}
	return undefined;
}

function meta(root: HTMLElement, ...keys: string[]): string | undefined {
	for (const key of keys) {
		const el =
			root.querySelector(`meta[property="${key}"]`) ?? root.querySelector(`meta[name="${key}"]`);
		const content = el?.getAttribute('content');
		if (content?.trim()) return content.trim();
	}
	return undefined;
}

/** Reads metadata from HTML: JSON-LD Recipe first, then OpenGraph, then <title>. */
export function parseMetadata(html: string, baseUrl: string): PageMetadata {
	const root = parseHtml(html);
	const recipe = findRecipe(root);
	const result: PageMetadata = { tags: [] };

	if (recipe) {
		result.name = cleanText(recipe.name);
		result.image = jsonLdImage(recipe.image, baseUrl);
		result.prepMinutes = durationToMinutes(recipe.prepTime);
		result.cookMinutes = durationToMinutes(recipe.cookTime);
		result.totalMinutes = durationToMinutes(recipe.totalTime);
		result.tags = suggestTags(recipe);
	}

	result.name ??= cleanText(meta(root, 'og:title', 'twitter:title'));
	result.image ??= httpsImage(
		meta(root, 'og:image:secure_url', 'og:image', 'og:image:url', 'twitter:image'),
		baseUrl
	);
	result.name ??= cleanText(root.querySelector('title')?.text);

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
