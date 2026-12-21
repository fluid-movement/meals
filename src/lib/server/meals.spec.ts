import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { mealSchema, type MealInput } from '#lib/meal-schema.ts';
import { household, mealUrl, requestedMeal } from './db/schema';
import {
	archiveMeal,
	createMeal,
	findByNormalizedName,
	getMeal,
	listMeals,
	restoreMeal,
	updateMeal
} from './meals';
import { createTestDb, type TestDb } from './test/db';

let t: TestDb;
let home: string;
let other: string;

const NOW = new Date('2026-12-21T12:00:00Z');
const input = (raw: Record<string, unknown>): MealInput => mealSchema.parse(raw);

function addHousehold(name: string): string {
	const [row] = t.db.insert(household).values({ name }).returning().all();
	return row.id;
}

beforeEach(() => {
	t = createTestDb();
	home = addHousehold('Home');
	other = addHousehold('Other');
});
afterEach(() => t.cleanup());

describe('createMeal / getMeal', () => {
	it('creates a meal with only a name', () => {
		const id = createMeal(t.db, home, input({ name: 'Pasta' }));
		const meal = getMeal(t.db, home, id);
		expect(meal).toMatchObject({
			name: 'Pasta',
			name_normalized: 'pasta',
			notes: null,
			effort: null,
			archived_at: null,
			urls: []
		});
	});

	it('stores several URLs in order with normalized forms, plus book and page', () => {
		const id = createMeal(
			t.db,
			home,
			input({
				name: 'Käsespätzle',
				urls: ['https://www.Example.com/a/?utm_source=x', 'http://b.example/r'],
				book_title: 'Omas Kochbuch',
				book_page: '42'
			})
		);
		const meal = getMeal(t.db, home, id)!;
		expect(meal.name_normalized).toBe('kasespatzle');
		expect(meal).toMatchObject({ book_title: 'Omas Kochbuch', book_page: '42' });
		expect(meal.urls.map((u) => u.url)).toEqual([
			'https://www.Example.com/a/?utm_source=x',
			'http://b.example/r'
		]);
		const stored = t.db
			.select({ n: mealUrl.url_normalized })
			.from(mealUrl)
			.orderBy(mealUrl.sort_order)
			.all();
		expect(stored.map((r) => r.n)).toEqual(['https://example.com/a', 'http://b.example/r']);
	});
});

describe('updateMeal', () => {
	it('replaces fields and URLs (several -> one -> none)', () => {
		const id = createMeal(
			t.db,
			home,
			input({ name: 'Pasta', urls: ['https://a.example', 'https://b.example'] })
		);
		expect(
			updateMeal(t.db, home, id, input({ name: 'Pasta al forno', urls: ['https://c.example'] }))
		).toBe(true);
		let meal = getMeal(t.db, home, id)!;
		expect(meal.name).toBe('Pasta al forno');
		expect(meal.name_normalized).toBe('pasta al forno');
		expect(meal.urls.map((u) => u.url)).toEqual(['https://c.example']);

		updateMeal(t.db, home, id, input({ name: 'Pasta al forno', effort: 2, book_title: 'Buch' }));
		meal = getMeal(t.db, home, id)!;
		expect(meal.urls).toEqual([]);
		expect(meal).toMatchObject({ effort: 2, book_title: 'Buch' });
	});
});

describe('archiveMeal / restoreMeal', () => {
	it('hides the meal from the list, deletes its open requests and can be restored', () => {
		const id = createMeal(t.db, home, input({ name: 'Pasta', urls: ['https://a.example'] }));
		const keep = createMeal(t.db, home, input({ name: 'Curry' }));
		t.db
			.insert(requestedMeal)
			.values([
				{ household_id: home, meal_id: id },
				{ household_id: home, meal_id: keep }
			])
			.run();

		expect(archiveMeal(t.db, home, id, NOW)).toBe(true);

		expect(listMeals(t.db, home).map((m) => m.id)).toEqual([keep]);
		expect(listMeals(t.db, home, { archived: true }).map((m) => m.id)).toEqual([id]);
		const archived = getMeal(t.db, home, id)!;
		expect(archived.archived_at).toEqual(NOW);
		expect(archived.urls).toHaveLength(1);
		const requests = t.db.select().from(requestedMeal).all();
		expect(requests.map((r) => r.meal_id)).toEqual([keep]);

		expect(restoreMeal(t.db, home, id)).toBe(true);
		expect(getMeal(t.db, home, id)!.archived_at).toBeNull();
		expect(listMeals(t.db, home).map((m) => m.id)).toEqual([keep, id]);
		expect(listMeals(t.db, home, { archived: true })).toEqual([]);
	});

	it('rolls back the archive when deleting the requests fails', () => {
		const id = createMeal(t.db, home, input({ name: 'Pasta' }));
		t.db.insert(requestedMeal).values({ household_id: home, meal_id: id }).run();
		t.db.$client.exec(
			`create trigger fail_request_delete before delete on requested_meal
			 begin select raise(abort, 'boom'); end`
		);
		expect(() => archiveMeal(t.db, home, id, NOW)).toThrow(/boom/);
		expect(getMeal(t.db, home, id)!.archived_at).toBeNull();
		expect(t.db.select().from(requestedMeal).all()).toHaveLength(1);
	});
});

describe('listMeals', () => {
	it('filters by normalized name and sorts by name', () => {
		createMeal(t.db, home, input({ name: 'Käsespätzle' }));
		createMeal(t.db, home, input({ name: 'Apfelstrudel' }));
		createMeal(t.db, home, input({ name: 'Kasseler' }));
		expect(listMeals(t.db, home).map((m) => m.name)).toEqual([
			'Apfelstrudel',
			'Käsespätzle',
			'Kasseler'
		]);
		expect(listMeals(t.db, home, { query: '  SPÄTZ ' }).map((m) => m.name)).toEqual([
			'Käsespätzle'
		]);
		expect(listMeals(t.db, home, { query: 'kas' }).map((m) => m.name)).toEqual([
			'Käsespätzle',
			'Kasseler'
		]);
	});

	it('treats LIKE wildcards in the filter literally', () => {
		createMeal(t.db, home, input({ name: 'Pasta' }));
		createMeal(t.db, home, input({ name: '100% Roggenbrot' }));
		expect(listMeals(t.db, home, { query: '%' }).map((m) => m.name)).toEqual(['100% Roggenbrot']);
		expect(listMeals(t.db, home, { query: '_' })).toEqual([]);
	});
});

describe('findByNormalizedName', () => {
	it('finds active and archived meals with the same normalized name', () => {
		const a = createMeal(t.db, home, input({ name: 'Käse Spätzle' }));
		const b = createMeal(t.db, home, input({ name: 'kase   spatzle' }));
		archiveMeal(t.db, home, b, NOW);
		createMeal(t.db, home, input({ name: 'Käsespätzle' }));
		const found = findByNormalizedName(t.db, home, '  KÄSE SPÄTZLE ');
		expect(found.map((m) => m.id).sort()).toEqual([a, b].sort());
		expect(found.find((m) => m.id === b)?.archived_at).toEqual(NOW);
	});
});

describe('household scoping', () => {
	it("makes another household's meals invisible and unchangeable", () => {
		const foreign = createMeal(t.db, other, input({ name: 'Pasta', urls: ['https://a.example'] }));
		t.db.insert(requestedMeal).values({ household_id: other, meal_id: foreign }).run();

		expect(getMeal(t.db, home, foreign)).toBeUndefined();
		expect(listMeals(t.db, home)).toEqual([]);
		expect(listMeals(t.db, home, { archived: true })).toEqual([]);
		expect(findByNormalizedName(t.db, home, 'Pasta')).toEqual([]);

		expect(updateMeal(t.db, home, foreign, input({ name: 'Hacked', urls: [] }))).toBe(false);
		expect(archiveMeal(t.db, home, foreign, NOW)).toBe(false);

		const untouched = getMeal(t.db, other, foreign)!;
		expect(untouched).toMatchObject({ name: 'Pasta', archived_at: null });
		expect(untouched.urls).toHaveLength(1);
		expect(
			t.db.select().from(requestedMeal).where(eq(requestedMeal.meal_id, foreign)).all()
		).toHaveLength(1);

		archiveMeal(t.db, other, foreign, NOW);
		expect(restoreMeal(t.db, home, foreign)).toBe(false);
		expect(getMeal(t.db, other, foreign)!.archived_at).toEqual(NOW);
	});
});
