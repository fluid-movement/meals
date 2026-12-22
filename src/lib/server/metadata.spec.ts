import { readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { request } from 'undici';
import {
	MAX_BODY_BYTES,
	PinnedAgent,
	checkUrl,
	durationToMinutes,
	fetchHtml,
	fetchMetadata,
	isAllowedAddress,
	parseMetadata,
	type Fetch,
	type FetchInit,
	type Lookup
} from './metadata';

const fixture = (name: string) =>
	readFileSync(new URL(`./metadata.fixtures/${name}`, import.meta.url), 'utf8');

const PUBLIC_IP = '93.184.216.34';

/** Resolver answering from a table; unknown hosts fail like NXDOMAIN. */
function fakeLookup(table: Record<string, string[]>): Lookup & { calls: string[] } {
	const calls: string[] = [];
	const fn = (hostname: string) => {
		calls.push(hostname);
		const addresses = table[hostname];
		if (!addresses) return Promise.reject(new Error('ENOTFOUND'));
		return Promise.resolve(
			addresses.map((address) => ({ address, family: address.includes(':') ? 6 : 4 }))
		);
	};
	return Object.assign(fn, { calls });
}

type Call = { url: string; init: FetchInit };

/** Fetch answering from a table of URL -> response factory; records every call. */
function fakeFetch(routes: Record<string, () => Response>): Fetch & { calls: Call[] } {
	const calls: Call[] = [];
	const fn = (url: string, init: FetchInit) => {
		calls.push({ url, init });
		const route = routes[url];
		if (!route) return Promise.reject(new Error(`unexpected fetch ${url}`));
		return Promise.resolve(route());
	};
	return Object.assign(fn, { calls });
}

const html = (body: string, headers: Record<string, string> = {}) =>
	new Response(body, {
		status: 200,
		headers: { 'content-type': 'text/html; charset=utf-8', ...headers }
	});
const redirect = (location: string) => new Response(null, { status: 302, headers: { location } });

describe('isAllowedAddress', () => {
	it.each([
		['127.0.0.1', 'loopback'],
		['127.255.255.254', 'loopback'],
		['10.0.0.1', 'private 10/8'],
		['172.16.0.1', 'private 172.16/12'],
		['172.31.255.255', 'private 172.16/12'],
		['192.168.1.1', 'private 192.168/16'],
		['169.254.169.254', 'link-local (cloud metadata)'],
		['100.64.0.1', 'CGNAT'],
		['100.127.255.255', 'CGNAT'],
		['0.0.0.0', '0.0.0.0/8'],
		['0.1.2.3', '0.0.0.0/8'],
		['224.0.0.1', 'multicast'],
		['240.0.0.1', 'reserved'],
		['255.255.255.255', 'broadcast'],
		['192.0.2.1', 'documentation'],
		['198.51.100.1', 'documentation'],
		['203.0.113.1', 'documentation'],
		['192.0.0.1', 'protocol assignments'],
		['192.88.99.1', '6to4 relay'],
		['198.18.0.1', 'benchmarking'],
		['198.19.255.255', 'benchmarking'],
		['::', 'unspecified'],
		['::1', 'IPv6 loopback'],
		['fe80::1', 'IPv6 link-local'],
		['febf::1', 'IPv6 link-local'],
		['fc00::1', 'unique-local'],
		['fd12:3456::1', 'unique-local'],
		['ff02::1', 'IPv6 multicast'],
		['::ffff:127.0.0.1', 'IPv4-mapped loopback'],
		['::ffff:10.0.0.1', 'IPv4-mapped private'],
		['::ffff:7f00:1', 'IPv4-mapped loopback, hex form'],
		['::ffff:169.254.169.254', 'IPv4-mapped link-local'],
		['::127.0.0.1', 'IPv4-compatible loopback'],
		['64:ff9b::10.0.0.1', 'NAT64 to private'],
		['::ffff:93.184.216.34', 'IPv4-mapped public'],
		['::93.184.216.34', 'IPv4-compatible public'],
		['64:ff9b::93.184.216.34', 'NAT64 to public'],
		['2001:db8::1', 'IPv6 documentation'],
		['2001::1', 'Teredo'],
		['2002:7f00:1::', '6to4 of loopback'],
		['fe80::1%en0', 'zone id'],
		['2130706433', 'decimal literal'],
		['0177.0.0.1', 'octal literal'],
		['0x7f.0.0.1', 'hex literal'],
		['not-an-ip', 'garbage']
	])('blocks %s (%s)', (ip) => {
		expect(isAllowedAddress(ip)).toBe(false);
	});

	it.each([
		'93.184.216.34',
		'8.8.8.8',
		'172.32.0.1',
		'100.128.0.1',
		'198.20.0.1',
		'223.255.255.255',
		'2606:4700::6810:84e5',
		'2001:4860:4860::8888'
	])('allows public %s', (ip) => {
		expect(isAllowedAddress(ip)).toBe(true);
	});
});

describe('checkUrl', () => {
	it.each([
		['http://2130706433/', 'blocked'],
		['http://0177.0.0.1/', 'blocked'],
		['http://0x7f.0.0.1/', 'blocked'],
		['http://1572395042/', 'ok'],
		['http://0x7f000001/', 'blocked'],
		['http://127.1/', 'blocked'],
		['http://127.0.0.1./', 'blocked'],
		['http://%31%32%37.0.0.1/', 'blocked'],
		['http://①②⑦.0.0.1/', 'blocked'],
		['http://012.0.0.1/', 'blocked'],
		['http://192.168.257/', 'blocked'],
		['http://[64:ff9b::a00:1]/', 'blocked'],
		['http://[fd00::1]/', 'blocked'],
		['http://user:pw@example.com/', 'blocked'],
		['http://93.184.216.34/', 'ok'],
		['http://[2606:4700::6810:84e5]/', 'ok'],
		['http://127.0.0.1/', 'blocked'],
		['http://[::1]/', 'blocked'],
		['http://[::ffff:127.0.0.1]/', 'blocked'],
		['http://[::ffff:7f00:1]/', 'blocked'],
		['http://example.com:8080/', 'blocked'],
		['https://example.com:22/', 'blocked'],
		['http://example.com:443/', 'ok'],
		['https://example.com:80/', 'ok'],
		['ftp://example.com/', 'invalid_url'],
		['file:///etc/passwd', 'invalid_url'],
		['not a url', 'invalid_url']
	])('%s -> %s', (url, expected) => {
		const result = checkUrl(url);
		expect(result.ok ? 'ok' : result.reason).toBe(expected);
	});
});

describe('fetchHtml (SSRF)', () => {
	it.each([
		['localhost', ['127.0.0.1']],
		['private.example', ['192.168.0.10']],
		['metadata.example', ['169.254.169.254']],
		['cgnat.example', ['100.64.1.1']],
		['ula.example', ['fd00::1']],
		['zero.example', ['0.0.0.0']],
		['unspecified.example', ['::']],
		['mapped.example', ['::ffff:10.0.0.1']],
		['mixed.example', [PUBLIC_IP, '10.0.0.1']],
		['mixed-first.example', ['10.0.0.1', PUBLIC_IP]]
	])('blocks %s resolving to %j without fetching', async (host, addresses) => {
		const lookup = fakeLookup({ [host]: addresses });
		const fetch = fakeFetch({});
		const result = await fetchHtml(`https://${host}/rezept`, { lookup, fetch });
		expect(result).toEqual({ ok: false, reason: 'blocked' });
		expect(fetch.calls).toHaveLength(0);
	});

	it('rejects bad ports and numeric literals before resolving', async () => {
		const lookup = fakeLookup({ 'example.com': [PUBLIC_IP] });
		const fetch = fakeFetch({});
		for (const url of ['http://example.com:8080/', 'http://2130706433/', 'http://0177.0.0.1/']) {
			expect(await fetchHtml(url, { lookup, fetch })).toEqual({ ok: false, reason: 'blocked' });
		}
		expect(lookup.calls).toHaveLength(0);
		expect(fetch.calls).toHaveLength(0);
	});

	it('connects to the vetted IP through a pinned agent', async () => {
		const lookup = fakeLookup({ 'recipes.example': [PUBLIC_IP] });
		const fetch = fakeFetch({ 'https://recipes.example/a': () => html('<title>A</title>') });
		const result = await fetchHtml('https://recipes.example/a', { lookup, fetch });
		expect(result).toMatchObject({ ok: true, url: 'https://recipes.example/a' });
		expect(lookup.calls).toEqual(['recipes.example']);
		const { init } = fetch.calls[0];
		expect(init.dispatcher).toBeInstanceOf(PinnedAgent);
		expect((init.dispatcher as PinnedAgent).address).toBe(PUBLIC_IP);
		expect(init.redirect).toBe('manual');
		expect(init.headers['user-agent']).toMatch(/Mozilla/);
		expect(init.headers).not.toHaveProperty('cookie');
	});

	it('re-validates every redirect hop and blocks a redirect to a private address', async () => {
		const lookup = fakeLookup({ 'recipes.example': [PUBLIC_IP], 'internal.example': ['10.0.0.5'] });
		const fetch = fakeFetch({
			'https://recipes.example/a': () => redirect('http://internal.example/admin')
		});
		expect(await fetchHtml('https://recipes.example/a', { lookup, fetch })).toEqual({
			ok: false,
			reason: 'blocked'
		});
		expect(fetch.calls.map((c) => c.url)).toEqual(['https://recipes.example/a']);
	});

	it.each([
		'http://127.0.0.1/',
		'http://2130706433/',
		'http://0177.0.0.1/',
		'http://0x7f.0.0.1/',
		'http://127.1/',
		'//127.0.0.1/',
		'http://[::1]/',
		'http://[::ffff:127.0.0.1]/',
		'http://user@recipes.example/',
		'http://recipes.example:8080/'
	])('blocks a redirect to %s', async (location) => {
		const lookup = fakeLookup({ 'recipes.example': [PUBLIC_IP] });
		const fetch = fakeFetch({ 'https://recipes.example/a': () => redirect(location) });
		const result = await fetchHtml('https://recipes.example/a', { lookup, fetch });
		expect(result).toEqual({ ok: false, reason: 'blocked' });
		expect(fetch.calls).toHaveLength(1);
	});

	it('follows relative redirects with a fresh pinned agent per hop', async () => {
		const lookup = fakeLookup({ 'a.example': [PUBLIC_IP], 'b.example': ['8.8.8.8'] });
		const fetch = fakeFetch({
			'https://a.example/x': () => redirect('/y'),
			'https://a.example/y': () => redirect('https://b.example/z'),
			'https://b.example/z': () => html('<title>Z</title>')
		});
		const result = await fetchHtml('https://a.example/x', { lookup, fetch });
		expect(result).toMatchObject({ ok: true, url: 'https://b.example/z' });
		expect(fetch.calls.map((c) => (c.init.dispatcher as PinnedAgent).address)).toEqual([
			PUBLIC_IP,
			PUBLIC_IP,
			'8.8.8.8'
		]);
	});

	it('gives up after 5 redirects', async () => {
		const lookup = fakeLookup({ 'loop.example': [PUBLIC_IP] });
		const routes: Record<string, () => Response> = {};
		for (let i = 0; i < 10; i++) routes[`https://loop.example/${i}`] = () => redirect(`/${i + 1}`);
		const fetch = fakeFetch(routes);
		const result = await fetchHtml('https://loop.example/0', { lookup, fetch });
		expect(result).toEqual({ ok: false, reason: 'too_many_redirects' });
		expect(fetch.calls).toHaveLength(6);
	});

	it.each(['application/json', 'image/jpeg', 'text/plain', ''])(
		'rejects content type %j',
		async (type) => {
			const lookup = fakeLookup({ 'recipes.example': [PUBLIC_IP] });
			const fetch = fakeFetch({
				'https://recipes.example/a': () =>
					new Response('{}', { headers: type ? { 'content-type': type } : {} })
			});
			const result = await fetchHtml('https://recipes.example/a', { lookup, fetch });
			expect(result).toEqual({ ok: false, reason: 'not_html' });
		}
	);

	it('accepts application/xhtml+xml', async () => {
		const lookup = fakeLookup({ 'recipes.example': [PUBLIC_IP] });
		const fetch = fakeFetch({
			'https://recipes.example/a': () =>
				new Response('<title>X</title>', { headers: { 'content-type': 'application/xhtml+xml' } })
		});
		expect(await fetchHtml('https://recipes.example/a', { lookup, fetch })).toMatchObject({
			ok: true
		});
	});

	it('rejects oversize bodies, declared or streamed', async () => {
		const lookup = fakeLookup({ 'recipes.example': [PUBLIC_IP] });
		const big = 'x'.repeat(MAX_BODY_BYTES + 1);
		const declared = fakeFetch({
			'https://recipes.example/a': () =>
				html('<title>small</title>', { 'content-length': String(MAX_BODY_BYTES + 1) })
		});
		expect(await fetchHtml('https://recipes.example/a', { lookup, fetch: declared })).toEqual({
			ok: false,
			reason: 'too_large'
		});
		const streamed = fakeFetch({ 'https://recipes.example/a': () => html(big) });
		expect(await fetchHtml('https://recipes.example/a', { lookup, fetch: streamed })).toEqual({
			ok: false,
			reason: 'too_large'
		});
	});

	it('times out', async () => {
		const lookup = fakeLookup({ 'slow.example': [PUBLIC_IP] });
		const fetch: Fetch = (_url, init) =>
			new Promise((_, reject) =>
				init.signal.addEventListener('abort', () => reject(new Error('aborted')))
			);
		expect(await fetchHtml('https://slow.example/', { lookup, fetch, timeoutMs: 20 })).toEqual({
			ok: false,
			reason: 'timeout'
		});
	});

	it('reports unresolvable hosts and HTTP errors as failures', async () => {
		const lookup = fakeLookup({ 'recipes.example': [PUBLIC_IP] });
		const fetch = fakeFetch({
			'https://recipes.example/gone': () => new Response('', { status: 404 })
		});
		expect(await fetchHtml('https://nowhere.example/', { lookup, fetch })).toEqual({
			ok: false,
			reason: 'fetch_failed'
		});
		expect(await fetchHtml('https://recipes.example/gone', { lookup, fetch })).toEqual({
			ok: false,
			reason: 'http_error'
		});
	});
});

describe('PinnedAgent', () => {
	let server: Server | undefined;
	afterEach(() => new Promise<void>((done) => (server ? server.close(() => done()) : done())));

	it('connects to the pinned address whatever the hostname resolves to', async () => {
		server = createServer((req, res) => res.end(`host=${req.headers.host}`));
		await new Promise<void>((done) => server!.listen(0, '127.0.0.1', done));
		const { port } = server.address() as AddressInfo;
		const agent = new PinnedAgent('127.0.0.1', 4);
		try {
			// The .invalid TLD never resolves: the request only succeeds through the pinned lookup.
			const res = await request(`http://recipes.invalid:${port}/`, { dispatcher: agent });
			expect(await res.body.text()).toBe(`host=recipes.invalid:${port}`);
		} finally {
			await agent.destroy();
		}
	});
});

describe('durationToMinutes', () => {
	it.each([
		['PT30M', 30],
		['PT1H30M', 90],
		['P0DT0H45M', 45],
		['PT1.5H', 90],
		['P1D', 1440],
		['PT90S', 2],
		['P0Y0M0DT0H30M0.000S', 30],
		['P1W', 10080],
		['P1Y1M', 525600 + 43200],
		['P1DT', undefined],
		['PT0M', undefined],
		['30 Minuten', undefined],
		['P', undefined],
		[45, undefined]
	])('%j -> %j', (input, expected) => {
		expect(durationToMinutes(input)).toBe(expected);
	});
});

describe('parseMetadata', () => {
	it('reads a Recipe from a JSON-LD @graph and prefers it over OpenGraph', () => {
		expect(parseMetadata(fixture('jsonld-graph.html'), 'https://blog.example/lasagne')).toEqual({
			name: 'Omas Lasagne & Salat',
			image: 'https://cdn.example.com/lasagne.jpg',
			prepMinutes: 30,
			cookMinutes: 60,
			totalMinutes: 90,
			tags: ['Italienisch', 'Hauptgericht', 'Auflauf', 'Pasta', 'Ofen', 'Familienessen']
		});
	});

	it('reads a plain JSON-LD array, skipping broken blocks, and resolves relative https images', () => {
		expect(parseMetadata(fixture('jsonld-plain.html'), 'https://rezepte.example/s/1')).toEqual({
			name: 'Shakshuka',
			image: 'https://rezepte.example/images/shakshuka.jpg',
			totalMinutes: 45,
			tags: ['Frühstück', 'vegetarisch', 'Eier']
		});
	});

	it('drops a relative image on an http page', () => {
		expect(parseMetadata(fixture('jsonld-plain.html'), 'http://rezepte.example/s/1').image).toBe(
			undefined
		);
	});

	it('falls back to OpenGraph', () => {
		expect(parseMetadata(fixture('opengraph.html'), 'https://x.example/')).toEqual({
			name: 'Linsen-Dal mit Kokos & Spinat',
			image: 'https://img.example.com/dal.jpg',
			tags: []
		});
	});

	it('falls back to <title> and drops non-https images', () => {
		expect(parseMetadata(fixture('title-only.html'), 'https://x.example/')).toEqual({
			name: 'Pfannkuchen wie früher',
			tags: []
		});
	});
});

describe('parseMetadata (markup variants)', () => {
	const recipe = '{"@type":"Recipe","name":"Suppe","totalTime":"PT30M"}';
	const page = (json: string, type = 'type="application/ld+json"') =>
		`<title>Nur der Titel</title><script ${type}>${json}</script>`;

	it.each([
		['mainEntity', page(`{"@type":"WebPage","mainEntity":${recipe}}`)],
		['a deeper nested object', page(`[{"@type":"Article","about":[{"item":${recipe}}]}]`)],
		['a type with charset', page(recipe, 'type="application/ld+json; charset=utf-8"')],
		['a type in capitals', page(recipe, 'TYPE="application/LD+JSON"')],
		['an unquoted type after another attribute', page(recipe, 'class=x type=application/ld+json')],
		['a type with a hex entity', page(recipe, 'type="application/ld&#x2B;json"')],
		['a type with a decimal entity', page(recipe, 'type="application/ld&#43;json"')],
		['a comment start in an attribute before it', `<div data-a="<!--">${page(recipe)}`],
		['a script tag in an attribute before it', `<div data-a='<script>'>${page(recipe)}`],
		['a comment start in a style before it', `<style><!-- a{}</style>${page(recipe)}`],
		['a comment start in a textarea before it', `<textarea><!--</textarea>${page(recipe)}`],
		['an HTML comment', page(`<!--\n${recipe}\n//-->`)],
		['CDATA', page(`//<![CDATA[\n${recipe}\n//]]>`)],
		['a trailing semicolon', page(`${recipe};`)],
		['a raw line break', page(recipe.replace('{', '{"description":"eins\nzwei",'))],
		['a self-closing script before it', `<script src="a.js"/>${page(recipe)}`]
	])('reads a Recipe with %s', (_, html) => {
		expect(parseMetadata(html, 'https://x.example/')).toEqual({
			name: 'Suppe',
			totalMinutes: 30,
			tags: []
		});
	});

	it('prefers the page recipe over one nested deeper in an earlier block', () => {
		const teaser =
			'{"@type":"ItemList","itemListElement":[{"item":{"@type":"Recipe","name":"X"}}]}';
		expect(parseMetadata(page(teaser) + page(`[${recipe}]`), 'https://x.example/').name).toBe(
			'Suppe'
		);
	});

	it('reads a <meta> whose name is written with entities', () => {
		const html = '<meta property="og&#58;title" content="Suppe"><title>Nur der Titel</title>';
		expect(parseMetadata(html, 'https://x.example/').name).toBe('Suppe');
	});

	it('skips commented-out elements and reads ">" inside a quoted value', () => {
		const html = `<!-- <title>alt</title> ${page(recipe)} --><meta content="Pasta > Pizza" name="og:title">`;
		expect(parseMetadata(html, 'https://x.example/').name).toBe('Pasta > Pizza');
	});
});

describe('parseMetadata (hostile pages)', () => {
	const marks = '\u0301\u0323'.repeat(200_000);
	const fill = (piece: string) => piece.repeat(Math.ceil(400_000 / piece.length));
	const ld = (json: string) => `<script type="application/ld+json">${json}</script>`;

	it.each([
		['nested tags', fill('<div>')],
		['nested tags in the title', `<title>${fill('<b>')}</title>`],
		['nested tags in a recipe name', ld(`{"@type":"Recipe","name":"${fill('<b>')}"}`)],
		['combining marks in a keyword', ld(`{"@type":"Recipe","keywords":"a${marks}"}`)],
		['open quotes in any tag', fill('<a b="')],
		['nested JSON', ld('['.repeat(200_000) + ']'.repeat(200_000))],
		['open comments', fill('<!--')],
		['open quotes', fill('<meta a="')],
		['open scripts', fill('<script>')]
	])('reads 400 KB of %s in under 500 ms', (_, hostile) => {
		const start = performance.now();
		const result = parseMetadata(`<title>Suppe</title>${hostile}`, 'https://x.example/');
		expect(performance.now() - start).toBeLessThan(500);
		expect(result.name).toBe('Suppe');
	});
});

describe('fetchMetadata', () => {
	it.each([
		['the header', 'text/html; charset=ISO-8859-1', '', 'latin1'],
		['a meta charset', 'text/html', '<meta charset="iso-8859-1">', 'latin1'],
		[
			'a meta http-equiv',
			'text/html',
			'<meta http-equiv="Content-Type" content="text/html; charset=iso-8859-1">',
			'latin1'
		],
		['UTF-8 for an unknown name', 'text/html; charset=quatsch', '', 'utf8'],
		['UTF-8 without a declaration', 'text/html', '', 'utf8']
	] as const)('decodes the page by %s', async (_, type, meta, encoding) => {
		const lookup = fakeLookup({ 'alt.example': [PUBLIC_IP] });
		const body = Buffer.from(`${meta}<title>Käsespätzle</title>`, encoding);
		const fetch = fakeFetch({
			'https://alt.example/': () => new Response(body, { headers: { 'content-type': type } })
		});
		expect(await fetchMetadata('https://alt.example/', { lookup, fetch })).toEqual({
			ok: true,
			metadata: { name: 'Käsespätzle', tags: [] }
		});
	});

	it('fetches and parses through the vetted connection', async () => {
		const lookup = fakeLookup({ 'blog.example': [PUBLIC_IP] });
		const fetch = fakeFetch({
			'https://blog.example/lasagne': () => html(fixture('jsonld-graph.html'))
		});
		const result = await fetchMetadata('https://blog.example/lasagne', { lookup, fetch });
		expect(result).toMatchObject({
			ok: true,
			metadata: { name: 'Omas Lasagne & Salat', image: 'https://cdn.example.com/lasagne.jpg' }
		});
	});

	it('reports failures instead of throwing', async () => {
		const lookup = fakeLookup({});
		const fetch = fakeFetch({});
		expect(await fetchMetadata('http://10.0.0.1/', { lookup, fetch })).toEqual({
			ok: false,
			reason: 'blocked'
		});
	});
});
