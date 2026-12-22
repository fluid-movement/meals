import { describe, expect, it } from 'vitest';
import { t } from './de.ts';

describe('t', () => {
	it('accepts only paths that lead to a string', () => {
		expect(t('meals.like', { name: 'Pizza' })).toContain('Pizza');
		// The directives fail `pnpm check` if `t` accepts any string again.
		// @ts-expect-error no such key
		expect(() => t('meals.likes')).toThrow();
		// @ts-expect-error a section, not a string
		expect(() => t('meals')).toThrow();
	});
});
