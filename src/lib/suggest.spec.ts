import { describe, expect, it } from 'vitest';
import { LIKED_BONUS, MAX_STALENESS_DAYS, pickWeighted, scoreMeals } from './suggest.ts';

const TODAY = '2026-12-21';
const m = (id: string, liked = false) => ({ id, liked });
const eaten = (entries: Record<string, string>) => new Map(Object.entries(entries));

describe('scoreMeals', () => {
	it('ranks longer ago first', () => {
		const out = scoreMeals({
			meals: [m('a'), m('b')],
			lastEatenByMeal: eaten({ a: '2026-12-01', b: '2026-10-01' }),
			today: TODAY
		});
		expect(out.map((x) => x.id)).toEqual(['b', 'a']);
	});

	it('boosts liked meals', () => {
		const out = scoreMeals({
			meals: [m('plain'), m('liked', true)],
			lastEatenByMeal: eaten({ plain: '2026-11-01', liked: '2026-11-01' }),
			today: TODAY
		});
		expect(out[0].id).toBe('liked');
		expect(out[0].weight).toBeCloseTo(out[1].weight * LIKED_BONUS);
	});

	it('can let a much staler plain meal beat a liked one', () => {
		const out = scoreMeals({
			meals: [m('plain'), m('liked', true)],
			lastEatenByMeal: eaten({ plain: '2026-08-01', liked: '2026-12-01' }),
			today: TODAY
		});
		expect(out[0].id).toBe('plain');
	});

	it('ranks never-eaten meals at the top', () => {
		const out = scoreMeals({
			meals: [m('old'), m('never')],
			lastEatenByMeal: eaten({ old: '2025-01-01' }),
			today: TODAY
		});
		expect(out[0].id).toBe('never');
		expect(out[0].weight).toBe(MAX_STALENESS_DAYS);
	});

	it('excludes meals eaten inside the window, keeps the boundary day', () => {
		const out = scoreMeals({
			meals: [m('recent'), m('edge'), m('today')],
			lastEatenByMeal: eaten({ recent: '2026-12-10', edge: '2026-12-07', today: TODAY }),
			today: TODAY,
			excludeDays: 14
		});
		expect(out.map((x) => x.id)).toEqual(['edge']);
	});

	it('caps staleness', () => {
		const out = scoreMeals({
			meals: [m('ancient')],
			lastEatenByMeal: eaten({ ancient: '2020-01-01' }),
			today: TODAY
		});
		expect(out[0].weight).toBe(MAX_STALENESS_DAYS);
	});
});

describe('pickWeighted', () => {
	const list = [
		{ id: 'a', weight: 1 },
		{ id: 'b', weight: 3 }
	];

	it('maps the rng onto the cumulative weights', () => {
		expect(pickWeighted(list, () => 0)?.id).toBe('a');
		expect(pickWeighted(list, () => 0.24)?.id).toBe('a');
		expect(pickWeighted(list, () => 0.25)?.id).toBe('b');
		expect(pickWeighted(list, () => 0.999)?.id).toBe('b');
	});

	it('is reproducible with a seeded rng', () => {
		const seeded = (seed: number) => () => {
			seed = (seed * 1664525 + 1013904223) % 4294967296;
			return seed / 4294967296;
		};
		const run = () => {
			const rng = seeded(42);
			return Array.from({ length: 5 }, () => pickWeighted(list, rng)?.id);
		};
		expect(run()).toEqual(run());
	});

	it('returns null for an empty list and skips zero weights', () => {
		expect(pickWeighted([], () => 0.5)).toBeNull();
		expect(
			pickWeighted(
				[
					{ id: 'z', weight: 0 },
					{ id: 'y', weight: 2 }
				],
				() => 0
			)?.id
		).toBe('y');
	});
});
