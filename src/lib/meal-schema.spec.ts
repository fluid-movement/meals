import { describe, expect, it } from 'vitest';
import { isHttpsUrl, mealSchema } from './meal-schema';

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
			book_title: '',
			effort: '',
			prep_minutes: '',
			image: ''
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

	it('accepts only https image URLs', () => {
		expect(parse({ name: 'X', image: 'https://img.example/a.jpg' }).success).toBe(true);
		expect(parse({ name: 'X', image: 'http://img.example/a.jpg' }).success).toBe(false);
		expect(parse({ name: 'X', image: 'javascript:alert(1)' }).success).toBe(false);
	});

	it('coerces numbers and enforces effort 1-3 and non-negative integers', () => {
		const ok = parse({
			name: 'X',
			effort: '2',
			prep_minutes: '0',
			cook_minutes: 15,
			servings: '4'
		});
		expect(ok.data).toMatchObject({ effort: 2, prep_minutes: 0, cook_minutes: 15, servings: 4 });
		expect(parse({ name: 'X', effort: '0' }).success).toBe(false);
		expect(parse({ name: 'X', effort: '4' }).success).toBe(false);
		expect(parse({ name: 'X', prep_minutes: '-1' }).success).toBe(false);
		expect(parse({ name: 'X', servings: '1.5' }).success).toBe(false);
		expect(parse({ name: 'X', cook_minutes: 'abc' }).success).toBe(false);
	});
});

describe('isHttpsUrl', () => {
	it('allows only https URLs as image sources', () => {
		expect(isHttpsUrl('https://img.example/a.jpg')).toBe(true);
		expect(isHttpsUrl('http://img.example/a.jpg')).toBe(false);
		expect(isHttpsUrl('data:image/png;base64,AAAA')).toBe(false);
		expect(isHttpsUrl(null)).toBe(false);
	});
});
