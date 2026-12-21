import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { mealSchema } from '#lib/meal-schema.ts';
import { emptyFilters, parseSearchFilters, type SearchFilters } from '#lib/search-filters.ts';
import { household, meal, mealTag, tag } from './db/schema';
import { archiveMeal, createMeal } from './meals';
import { searchMeals } from './search';
import { createTestDb, type TestDb } from './test/db';

let t: TestDb;
let home: string;
let other: string;

const addHousehold = (name: string) =>
	t.db.insert(household).values({ name }).returning().all()[0].id;

function addTag(householdId: string, name: string) {
	return t.db
		.insert(tag)
		.values({ household_id: householdId, name, normalized: name.toLowerCase() })
		.returning()
		.all()[0].id;
}

function addMeal(householdId: string, input: Record<string, unknown>, tags: string[] = []): string {
	const id = createMeal(t.db, householdId, mealSchema.parse(input));
	for (const tagId of tags) {
		t.db.insert(mealTag).values({ household_id: householdId, meal_id: id, tag_id: tagId }).run();
	}
	return id;
}

const search = (householdId: string, filters: Partial<SearchFilters>) =>
	searchMeals(t.db, householdId, { ...emptyFilters, ...filters }).map((m) => m.name);

beforeEach(() => {
	t = createTestDb();
	home = addHousehold('home');
	other = addHousehold('other');
});
afterEach(() => t.cleanup());

describe('searchMeals', () => {
	it('matches name, notes and umlaut-less input', () => {
		addMeal(home, { name: 'Käsespätzle' });
		addMeal(home, { name: 'Suppe', notes: 'mit Zitronengras' });
		addMeal(home, { name: 'Pizza' });
		expect(search(home, { q: 'kasespatzle' })).toEqual(['Käsespätzle']);
		expect(search(home, { q: 'Käse' })).toEqual(['Käsespätzle']);
		expect(search(home, { q: 'zitronen' })).toEqual(['Suppe']);
		expect(search(home, { q: '%' })).toEqual([]);
	});

	it('combines include and exclude tags', () => {
		const chicken = addTag(home, 'Hähnchen');
		const fish = addTag(home, 'Fisch');
		const rice = addTag(home, 'Reis');
		addMeal(home, { name: 'Curry' }, [chicken, rice]);
		addMeal(home, { name: 'Paella' }, [chicken, fish, rice]);
		addMeal(home, { name: 'Sushi' }, [fish, rice]);
		expect(search(home, { inc: [chicken], exc: [fish] })).toEqual(['Curry']);
		expect(search(home, { inc: [chicken, rice] })).toEqual(['Curry', 'Paella']);
		expect(search(home, { exc: [fish] })).toEqual(['Curry']);
	});

	it('filters by total time, excluding meals without times only when set', () => {
		addMeal(home, { name: 'Schnell', prep_minutes: 5, cook_minutes: 10 });
		addMeal(home, { name: 'Nur Kochzeit', cook_minutes: 20 });
		addMeal(home, { name: 'Lang', prep_minutes: 30, cook_minutes: 60 });
		addMeal(home, { name: 'Ohne Zeit' });
		expect(search(home, { maxMinutes: 20 })).toEqual(['Nur Kochzeit', 'Schnell']);
		expect(search(home, {})).toHaveLength(4);
	});

	it('filters by effort (up to) and liked', () => {
		const easy = addMeal(home, { name: 'Easy', effort: 1 });
		addMeal(home, { name: 'Projekt', effort: 3 });
		addMeal(home, { name: 'Unbekannt' });
		t.db.update(meal).set({ liked: true }).where(eq(meal.id, easy)).run();
		expect(search(home, { effort: 2 })).toEqual(['Easy']);
		expect(search(home, { liked: true })).toEqual(['Easy']);
		expect(search(home, { effort: 3, liked: true })).toEqual(['Easy']);
	});

	it('never returns archived meals', () => {
		const id = addMeal(home, { name: 'Alt' });
		addMeal(home, { name: 'Neu' });
		archiveMeal(t.db, home, id, new Date('2026-12-01'));
		expect(search(home, {})).toEqual(['Neu']);
		expect(search(home, { q: 'alt' })).toEqual([]);
	});

	it('is scoped to the household and ignores foreign tag ids', () => {
		const mine = addTag(home, 'Reis');
		const foreign = addTag(other, 'Reis');
		addMeal(home, { name: 'Meins' }, [mine]);
		addMeal(other, { name: 'Fremd' }, [foreign]);
		expect(search(home, {})).toEqual(['Meins']);
		expect(search(home, { inc: [foreign] })).toEqual(['Meins']);
		expect(search(home, { exc: [foreign] })).toEqual(['Meins']);
		expect(search(home, { inc: [mine] })).toEqual(['Meins']);
		expect(search(other, { inc: [mine] })).toEqual(['Fremd']);
	});

	it('answers a combined query on 2000 meals within 100 ms', () => {
		const tags = ['Hähnchen', 'Fisch', 'Reis', 'Scharf', 'Suppe'].map((n) => addTag(home, n));
		const rows = Array.from({ length: 2000 }, (_, i) => ({
			id: crypto.randomUUID(),
			household_id: home,
			name: `Gericht ${i} ${i % 7 === 0 ? 'Käse' : 'Gemüse'}`,
			name_normalized: `gericht ${i} ${i % 7 === 0 ? 'kase' : 'gemuse'}`,
			notes: i % 5 === 0 ? 'Mit Soße' : null,
			prep_minutes: i % 40,
			cook_minutes: i % 50
		}));
		t.db.transaction((tx) => {
			tx.insert(meal).values(rows).run();
			const links = rows.flatMap((r, i) =>
				tags
					.filter((_, k) => (i + k) % 3 === 0)
					.map((tagId) => ({ household_id: home, meal_id: r.id, tag_id: tagId }))
			);
			for (let i = 0; i < links.length; i += 500) {
				tx.insert(mealTag)
					.values(links.slice(i, i + 500))
					.run();
			}
		});
		const filters = { ...emptyFilters, q: 'käse', inc: [tags[0]], exc: [tags[1]], maxMinutes: 60 };
		const start = performance.now();
		const found = searchMeals(t.db, home, filters);
		const elapsed = performance.now() - start;
		expect(found.length).toBeGreaterThan(0);
		expect(elapsed).toBeLessThan(100);
	});
});

describe('parseSearchFilters', () => {
	it('reads the URL and lets include win over exclude', () => {
		const params = new URLSearchParams(
			'q= Pasta &inc=a&inc=b&exc=b&exc=c&maxMinutes=30&effort=2&liked=1'
		);
		expect(parseSearchFilters(params)).toEqual({
			q: 'Pasta',
			inc: ['a', 'b'],
			exc: ['c'],
			maxMinutes: 30,
			effort: 2,
			liked: true
		});
	});

	it('drops invalid numbers', () => {
		const parsed = parseSearchFilters(new URLSearchParams('maxMinutes=-5&effort=9'));
		expect(parsed.maxMinutes).toBeNull();
		expect(parsed.effort).toBeNull();
	});
});
