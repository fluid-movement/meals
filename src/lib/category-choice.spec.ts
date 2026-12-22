import { describe, expect, it } from 'vitest';
import { categoryIdOf, NO_CATEGORY } from './category-choice.ts';

describe('categoryIdOf', () => {
	it('reads the "no category" sentinel and empty values as null', () => {
		expect(categoryIdOf(NO_CATEGORY)).toBeNull();
		expect(categoryIdOf('')).toBeNull();
		expect(categoryIdOf(null)).toBeNull();
		expect(categoryIdOf(undefined)).toBeNull();
	});

	it('keeps a real category id', () => {
		expect(categoryIdOf('cat-1')).toBe('cat-1');
	});
});
