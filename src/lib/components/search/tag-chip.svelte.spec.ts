import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import type { TagState } from '#lib/search-filters.ts';
import TagChip from './tag-chip.svelte';

describe('TagChip', () => {
	it.each([
		['neutral', 'include'],
		['include', 'exclude'],
		['exclude', 'neutral']
	] as [TagState, TagState][])('tap moves %s to %s', async (state, expected) => {
		const seen: TagState[] = [];
		await render(TagChip, {
			name: 'Hähnchen',
			state,
			onchange: (next: TagState) => seen.push(next)
		});
		await page.getByRole('button').click();
		expect(seen).toEqual([expected]);
	});

	it('labels the current state for screen readers', async () => {
		await render(TagChip, { name: 'Fisch', state: 'exclude' });
		await expect.element(page.getByRole('button', { name: 'Fisch: nicht dabei' })).toBeVisible();
	});
});
