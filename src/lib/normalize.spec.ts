import { describe, expect, it } from 'vitest';
import { normalizeName, normalizeUrl } from './normalize';

describe('normalizeName', () => {
	it('lowercases, trims and collapses whitespace', () => {
		expect(normalizeName('  Spaghetti   Bolognese\t\n ')).toBe('spaghetti bolognese');
	});

	it('folds German umlauts and ß', () => {
		expect(normalizeName('Käsespätzle')).toBe('kasespatzle');
		expect(normalizeName('ÖFEN Über Größe')).toBe('ofen uber grosse');
		expect(normalizeName('Weißwurst')).toBe(normalizeName('weisswurst'));
	});

	it('strips remaining diacritics, also in decomposed input', () => {
		expect(normalizeName('Crème Brûlée')).toBe('creme brulee');
		expect(normalizeName('Jalapeño')).toBe('jalapeno');
		expect(normalizeName('Ka\u0308se')).toBe('kase');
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
