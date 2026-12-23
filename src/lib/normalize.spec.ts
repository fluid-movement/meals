import { describe, expect, it } from 'vitest';
import { hostOf, normalizeName, normalizeUrl } from './normalize';

describe('normalizeName', () => {
	it('lowercases, trims and collapses whitespace', () => {
		expect(normalizeName('  Spaghetti   Bolognese\t\n ')).toBe('spaghetti bolognese');
	});

	it('folds German umlauts to ae/oe/ue and ß to ss', () => {
		expect(normalizeName('Käsespätzle')).toBe('kaesespaetzle');
		expect(normalizeName('Straße')).toBe('strasse');
		expect(normalizeName('ÖFEN Über Größe')).toBe('oefen ueber groesse');
		expect(normalizeName('Weißwurst')).toBe(normalizeName('weisswurst'));
		expect(normalizeName('Spätzle')).toBe(normalizeName('Spaetzle'));
	});

	it('strips remaining diacritics, also in decomposed input', () => {
		expect(normalizeName('Crème Brûlée')).toBe('creme brulee');
		expect(normalizeName('Jalapeño')).toBe('jalapeno');
		// a decomposed umlaut (a + combining diaeresis) folds like the composed one
		expect(normalizeName('Ka\u0308se')).toBe('kaese');
	});

	it('folds long runs of combining marks quickly', () => {
		const hostile = `Spa\u0308tzle ${'\u0301\u0323'.repeat(50_000)}`;
		const start = performance.now();
		expect(normalizeName(hostile)).toBe('spaetzle ');
		// Seconds without the joiner, a few milliseconds with it.
		expect(performance.now() - start).toBeLessThan(500);
	});
});

describe('normalizeUrl', () => {
	it('lowercases the host and strips www.', () => {
		expect(normalizeUrl('https://WWW.Chefkoch.DE/Rezepte/123')).toBe(
			'https://chefkoch.de/Rezepte/123'
		);
	});

	it('drops utm_* and click-id tracking params but keeps real ones', () => {
		expect(
			normalizeUrl(
				'https://example.com/recipe?id=7&utm_source=ig&UTM_Medium=x&fbclid=abc&gclid=1&page=2'
			)
		).toBe('https://example.com/recipe?id=7&page=2');
		expect(normalizeUrl('https://example.com/r?utm_campaign=a')).toBe('https://example.com/r');
	});

	it('drops the trailing slash', () => {
		expect(normalizeUrl('https://example.com/pasta/')).toBe('https://example.com/pasta');
		expect(normalizeUrl('https://example.com/')).toBe('https://example.com');
	});

	it('makes equivalent URLs equal', () => {
		expect(normalizeUrl('http://www.example.com/a/?utm_source=x')).toBe(
			normalizeUrl('http://example.com/a')
		);
	});

	it('returns unparseable input trimmed', () => {
		expect(normalizeUrl('  not a url ')).toBe('not a url');
	});
});

describe('hostOf', () => {
	it.each([
		['https://chefkoch.de/rezepte/1', 'chefkoch.de'],
		['http://WWW.Chefkoch.DE', 'chefkoch.de'],
		['https://anna:geheim@www.chefkoch.de?id=1', 'chefkoch.de'],
		['https://chefkoch.de#a/b', 'chefkoch.de'],
		['https://chefkoch.de:443/a', 'chefkoch.de'],
		['https://chefkoch.de:8080/a', 'chefkoch.de:8080'],
		['https://mobile.chefkoch.de/a', 'mobile.chefkoch.de'],
		['https://www./a', undefined],
		['kein Link?u=https://chefkoch.de', undefined]
	])('%s: %s', (url, host) => {
		expect(hostOf(normalizeUrl(url))).toBe(host);
	});
});
