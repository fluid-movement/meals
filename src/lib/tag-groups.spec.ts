import { describe, expect, it } from 'vitest';
import { de } from './i18n/de.ts';
import { groupTags } from './tag-groups.ts';

const categories = [
	{ id: 'b', name: 'Beilage' },
	{ id: 'empty', name: 'Leer' },
	{ id: 'a', name: 'Art' }
];
const tag = (name: string, category_id: string | null) => ({ name, category_id });

describe('groupTags', () => {
	it('keeps the order of categories and tags, leaves out empty ones, puts the rest last', () => {
		const tags = [
			tag('lose', null),
			tag('Auflauf', 'a'),
			tag('Brot', 'b'),
			tag('verwaist', 'deleted'),
			tag('Curry', 'a')
		];
		expect(
			groupTags(tags, categories).map((g) => [g.key, g.label, g.tags.map((t) => t.name)])
		).toEqual([
			['b', 'Beilage', ['Brot']],
			['a', 'Art', ['Auflauf', 'Curry']],
			[null, de.tags.picker.uncategorized, ['lose', 'verwaist']]
		]);
	});

	it('gives no group without tags', () => {
		expect(groupTags([], categories)).toEqual([]);
	});
});
