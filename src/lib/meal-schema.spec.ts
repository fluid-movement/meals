import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { isIsoDate } from './date';
import { fileMealSchema, MEAL_LIMITS, mealSchema } from './meal-schema';
import { parseSearchFilters } from './search-filters';

const parse = (input: Record<string, unknown>) => mealSchema.safeParse(input);

describe('mealSchema', () => {
	it('accepts a name alone and leaves everything else empty', () => {
		const result = parse({ name: '  Pasta  ' });
		expect(result.success).toBe(true);
		expect(result.data).toEqual({ name: 'Pasta', urls: [] });
	});

	it('treats empty form fields as not given', () => {
		const result = parse({
			name: 'Pasta',
			urls: ['', '  '],
			book_id: '',
			effort: ''
		});
		expect(result.success).toBe(true);
		expect(result.data).toEqual({ name: 'Pasta', urls: [] });
	});

	it('rejects a missing or blank name', () => {
		expect(parse({}).success).toBe(false);
		expect(parse({ name: '   ' }).success).toBe(false);
	});

	it('accepts http and https URLs', () => {
		const result = parse({ name: 'X', urls: ['http://a.example/r', 'https://b.example/r'] });
		expect(result.data?.urls).toEqual(['http://a.example/r', 'https://b.example/r']);
	});

	it.each([
		'javascript:alert(1)',
		'data:text/html,<script>alert(1)</script>',
		'ftp://example.com/recipe.txt',
		'file:///etc/passwd',
		'not a url'
	])('rejects the URL %s', (url) => {
		const result = parse({ name: 'X', urls: ['https://ok.example', url] });
		expect(result.success).toBe(false);
		expect(result.error?.issues[0].path[0]).toBe('urls');
	});

	it('coerces effort and enforces 1-3', () => {
		expect(parse({ name: 'X', effort: '2' }).data?.effort).toBe(2);
		expect(parse({ name: 'X', effort: '0' }).success).toBe(false);
		expect(parse({ name: 'X', effort: '4' }).success).toBe(false);
	});
});

const url = (length: number) => 'https://a.de/'.padEnd(length, 'a');

const errorsOf = (input: Record<string, unknown>): Record<string, string[] | undefined> => {
	const result = fileMealSchema.safeParse({ name: 'x', ...input });
	return result.success ? {} : z.flattenError(result.error).fieldErrors;
};

describe('mealSchema limits', () => {
	const L = MEAL_LIMITS;
	it.each([
		['name', 'a'.repeat(L.name), 'a'.repeat(L.name + 1)],
		['book_title', 'a'.repeat(L.bookTitle), 'a'.repeat(L.bookTitle + 1)],
		['book_page', 'a'.repeat(L.bookPage), 'a'.repeat(L.bookPage + 1)],
		['urls', [url(L.url)], [url(L.url + 1)]],
		['urls', Array(L.urls).fill(url(20)), Array(L.urls + 1).fill(url(20))]
	])('%s: accepts the limit and rejects more', (field, ok, tooMuch) => {
		expect(errorsOf({ [field]: ok })).toEqual({});
		expect(errorsOf({ [field]: tooMuch })[field]?.[0]).toMatch(/höchstens|Höchstens/);
	});

	it.each(['name', 'book_title', 'book_page', 'urls'])(
		'%s: rejects NUL with a German message',
		(field) => {
			const value = field === 'urls' ? 'https://a.de/\0' : 'a\0b';
			expect(errorsOf({ [field]: value })[field]?.[0]).toContain('ungültiges Zeichen');
		}
	);

	it('counts the typed characters of a URL, not its percent-encoded form', () => {
		expect(errorsOf({ urls: [`https://a.de/${'€'.repeat(600)}`] })).toEqual({});
	});
});

it('dates are accepted from 1900-01-01 to 2999-12-31 only', () => {
	expect(['1900-01-01', '2999-12-31'].map(isIsoDate)).toEqual([true, true]);
	expect(['1899-12-31', '3000-01-01', '9999-12-31', '0000-01-01'].map(isIsoDate)).toEqual([
		false,
		false,
		false,
		false
	]);
});

it('search filters ignore NUL characters', () => {
	const filters = parseSearchFilters(new URLSearchParams('q=%00abcd&inc=a%00&exc=%00'));
	expect(filters).toMatchObject({ q: 'abcd', inc: ['a'], exc: [] });
});
