import { describe, expect, it } from 'vitest';
import {
	forgottenFavourites,
	libraryCounts,
	mostEaten,
	tagBreakdown,
	varietyScore,
	type EatenItem,
	type LibraryMeal
} from './stats';

const TODAY = '2026-12-21';
const eat = (mealId: string, date: string): EatenItem => ({ mealId, name: mealId, date });

describe('mostEaten', () => {
	const items = [
		eat('pasta', '2026-12-20'),
		eat('pasta', '2026-12-01'),
		eat('pasta', '2026-01-01'),
		eat('curry', '2026-12-10'),
		eat('curry', '2026-02-01'),
		eat('soup', '2026-12-21'),
		eat('future', '2026-12-25')
	];

	it('ranks all-time and ignores future dates', () => {
		expect(mostEaten(items, TODAY, null).map((m) => [m.mealId, m.count])).toEqual([
			['pasta', 3],
			['curry', 2],
			['soup', 1]
		]);
	});

	it('limits to the last 30 days (today included) and to five rows', () => {
		expect(mostEaten(items, TODAY, 30).map((m) => m.mealId)).toEqual(['pasta', 'curry', 'soup']);
		expect(mostEaten(items, TODAY, 30)[0].count).toBe(2);
		expect(mostEaten([eat('edge', '2026-11-21'), eat('in', '2026-11-22')], TODAY, 30)).toEqual([
			{ mealId: 'in', name: 'in', count: 1 }
		]);
		const many = ['a', 'b', 'c', 'd', 'e', 'f'].map((m) => eat(m, TODAY));
		expect(mostEaten(many, TODAY, null)).toHaveLength(5);
	});
});

describe('varietyScore', () => {
	it('is distinct meals over eaten items within the window', () => {
		const items = [
			eat('a', '2026-12-20'),
			eat('a', '2026-12-19'),
			eat('b', '2026-12-18'),
			eat('c', '2026-10-30')
		];
		expect(varietyScore(items, TODAY, 30)).toEqual({ distinct: 2, total: 3, score: 2 / 3 });
		expect(varietyScore(items, TODAY, 90)).toEqual({ distinct: 3, total: 4, score: 0.75 });
	});

	it('has no score when nothing was eaten', () => {
		expect(varietyScore([], TODAY, 30)).toEqual({ distinct: 0, total: 0, score: null });
	});
});

describe('tagBreakdown', () => {
	const tags = [
		{
			mealId: 'pasta',
			tagId: 'it',
			tagName: 'Italienisch',
			categoryId: 'k',
			categoryName: 'Küche'
		},
		{
			mealId: 'pizza',
			tagId: 'it',
			tagName: 'Italienisch',
			categoryId: 'k',
			categoryName: 'Küche'
		},
		{ mealId: 'curry', tagId: 'in', tagName: 'Indisch', categoryId: 'k', categoryName: 'Küche' },
		{ mealId: 'curry', tagId: 'vg', tagName: 'Vegan', categoryId: null, categoryName: null },
		{ mealId: 'old', tagId: 'xx', tagName: 'Alt', categoryId: 'k', categoryName: 'Küche' }
	];
	const items = [
		eat('pasta', '2026-12-20'),
		eat('pasta', '2026-12-10'),
		eat('pizza', '2026-12-01'),
		eat('curry', '2026-12-05'),
		eat('old', '2026-06-01')
	];

	it('counts eaten items per tag within 90 days, grouped by category with uncategorised last', () => {
		const groups = tagBreakdown(items, tags, TODAY, 90);
		expect(groups.map((g) => [g.categoryName, g.total])).toEqual([
			['Küche', 4],
			[null, 1]
		]);
		expect(groups[0].tags.map((x) => [x.name, x.count])).toEqual([
			['Italienisch', 3],
			['Indisch', 1]
		]);
	});

	it('is empty without eaten items', () => {
		expect(tagBreakdown([], tags, TODAY, 90)).toEqual([]);
	});
});

describe('forgottenFavourites and libraryCounts', () => {
	const meal = (id: string, over: Partial<LibraryMeal> = {}): LibraryMeal => ({
		id,
		name: id,
		liked: true,
		archived: false,
		image: null,
		...over
	});
	const meals = [
		meal('recent'),
		meal('exactly90'),
		meal('old'),
		meal('never'),
		meal('unliked', { liked: false }),
		meal('archivedFav', { archived: true })
	];
	const last = new Map([
		['recent', '2026-12-01'],
		['exactly90', '2026-09-22'],
		['old', '2026-01-01'],
		['unliked', '2026-01-01'],
		['archivedFav', '2026-01-01']
	]);

	it('lists liked active meals not eaten for 90+ days, never-eaten first', () => {
		expect(forgottenFavourites(meals, last, TODAY).map((m) => m.id)).toEqual([
			'never',
			'old',
			'exactly90'
		]);
	});

	it('counts only active meals', () => {
		expect(libraryCounts(meals, last)).toEqual({ active: 5, neverEaten: 1, liked: 4 });
	});
});
