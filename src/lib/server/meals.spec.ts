import { beforeEach, describe, expect, it } from 'vitest';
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
import { useTestDb } from './test/db';

const t = useTestDb();
let home: string;
let other: string;

const NOW = new Date('2026-12-21T12:00:00Z');
const input = (raw: Record<string, unknown>): MealInput => mealSchema.parse(raw);

async function addHousehold(name: string): Promise<string> {
	const [row] = await t.db.insert(household).values({ name }).returning();
	return row.id;
}

beforeEach(async () => {
	home = await addHousehold('Home');
	other = await addHousehold('Other');
});

describe('createMeal / getMeal', () => {
	it('creates a meal with only a name', async () => {
		const id = await createMeal(t.db, home, input({ name: 'Pasta' }));
		const meal = await getMeal(t.db, home, id);
		expect(meal).toMatchObject({
			name: 'Pasta',
			name_normalized: 'pasta',
			notes: null,
			effort: null,
			archived_at: null,
			urls: []
		});
	});

	it('stores several URLs in order with normalized forms, plus book and page', async () => {
		const id = await createMeal(
			t.db,
			home,
			input({
				name: 'Käsespätzle',
				urls: ['https://www.Example.com/a/?utm_source=x', 'http://b.example/r'],
				book_title: 'Omas Kochbuch',
				book_page: '42'
			})
		);
		const meal = (await getMeal(t.db, home, id))!;
		expect(meal.name_normalized).toBe('kaesespaetzle');
		expect(meal).toMatchObject({ book_title: 'Omas Kochbuch', book_page: '42' });
		expect(meal.urls.map((u) => u.url)).toEqual([
			'https://www.Example.com/a/?utm_source=x',
			'http://b.example/r'
		]);
		const stored = await t.db
			.select({ n: mealUrl.url_normalized })
			.from(mealUrl)
			.orderBy(mealUrl.sort_order);
		expect(stored.map((r) => r.n)).toEqual(['https://example.com/a', 'http://b.example/r']);
	});
});

describe('updateMeal', () => {
	it('replaces fields and URLs (several -> one -> none)', async () => {
		const id = await createMeal(
			t.db,
			home,
			input({ name: 'Pasta', urls: ['https://a.example', 'https://b.example'] })
		);
		expect(
			await updateMeal(
				t.db,
				home,
				id,
				input({ name: 'Pasta al forno', urls: ['https://c.example'] })
			)
		).toBe(true);
		let meal = (await getMeal(t.db, home, id))!;
		expect(meal.name).toBe('Pasta al forno');
		expect(meal.name_normalized).toBe('pasta al forno');
		expect(meal.urls.map((u) => u.url)).toEqual(['https://c.example']);

		await updateMeal(
			t.db,
			home,
			id,
			input({ name: 'Pasta al forno', effort: 2, book_title: 'Buch' })
		);
		meal = (await getMeal(t.db, home, id))!;
		expect(meal.urls).toEqual([]);
		expect(meal).toMatchObject({ effort: 2, book_title: 'Buch' });
	});
});

describe('archiveMeal / restoreMeal', () => {
	it('hides the meal from the list, deletes its open requests and can be restored', async () => {
		const id = await createMeal(t.db, home, input({ name: 'Pasta', urls: ['https://a.example'] }));
		const keep = await createMeal(t.db, home, input({ name: 'Curry' }));
		await t.db.insert(requestedMeal).values([
			{ household_id: home, meal_id: id },
			{ household_id: home, meal_id: keep }
		]);

		expect(await archiveMeal(t.db, home, id, NOW)).toBe(true);

		expect((await listMeals(t.db, home)).map((m) => m.id)).toEqual([keep]);
		expect((await listMeals(t.db, home, { archived: true })).map((m) => m.id)).toEqual([id]);
		const archived = (await getMeal(t.db, home, id))!;
		expect(archived.archived_at).toEqual(NOW);
		expect(archived.urls).toHaveLength(1);
		const requests = await t.db.select().from(requestedMeal).orderBy(requestedMeal.requested_at);
		expect(requests.map((r) => r.meal_id)).toEqual([keep]);

		expect(await restoreMeal(t.db, home, id)).toBe(true);
		expect((await getMeal(t.db, home, id))!.archived_at).toBeNull();
		expect((await listMeals(t.db, home)).map((m) => m.id)).toEqual([keep, id]);
		expect(await listMeals(t.db, home, { archived: true })).toEqual([]);
	});

	it('rolls back the archive when deleting the requests fails', async () => {
		const id = await createMeal(t.db, home, input({ name: 'Pasta' }));
		await t.db.insert(requestedMeal).values({ household_id: home, meal_id: id });
		await t.db.$client.query(
			`create function fail_request_delete() returns trigger language plpgsql as
			 $$ begin raise exception 'boom'; end $$;
			 create trigger fail_request_delete before delete on requested_meal
			 for each row execute function fail_request_delete();`
		);
		try {
			const failure = await archiveMeal(t.db, home, id, NOW).catch((e: Error) => e);
			expect(failure).toBeInstanceOf(Error);
			expect(String((failure as Error).cause)).toMatch(/boom/);
			expect((await getMeal(t.db, home, id))!.archived_at).toBeNull();
			expect(await t.db.select().from(requestedMeal)).toHaveLength(1);
		} finally {
			await t.db.$client.query(
				'drop trigger fail_request_delete on requested_meal; drop function fail_request_delete();'
			);
		}
	});
});

describe('listMeals', () => {
	it('filters by normalized name and sorts by name', async () => {
		await createMeal(t.db, home, input({ name: 'Käsespätzle' }));
		await createMeal(t.db, home, input({ name: 'Apfelstrudel' }));
		await createMeal(t.db, home, input({ name: 'Kasseler' }));
		expect((await listMeals(t.db, home)).map((m) => m.name)).toEqual([
			'Apfelstrudel',
			'Käsespätzle',
			'Kasseler'
		]);
		expect((await listMeals(t.db, home, { query: '  SPÄTZ ' })).map((m) => m.name)).toEqual([
			'Käsespätzle'
		]);
		expect((await listMeals(t.db, home, { query: 'ka' })).map((m) => m.name)).toEqual([
			'Käsespätzle',
			'Kasseler'
		]);
	});

	it('treats LIKE wildcards in the filter literally', async () => {
		await createMeal(t.db, home, input({ name: 'Pasta' }));
		await createMeal(t.db, home, input({ name: '100% Roggenbrot' }));
		expect((await listMeals(t.db, home, { query: '%' })).map((m) => m.name)).toEqual([
			'100% Roggenbrot'
		]);
		expect(await listMeals(t.db, home, { query: '_' })).toEqual([]);
	});
});

describe('findByNormalizedName', () => {
	it('finds active and archived meals with the same normalized name', async () => {
		const a = await createMeal(t.db, home, input({ name: 'Käse Spätzle' }));
		const b = await createMeal(t.db, home, input({ name: 'Kaese   Spaetzle' }));
		await archiveMeal(t.db, home, b, NOW);
		await createMeal(t.db, home, input({ name: 'Käsespätzle' }));
		const found = await findByNormalizedName(t.db, home, '  KÄSE SPÄTZLE ');
		expect(found.map((m) => m.id).sort()).toEqual([a, b].sort());
		expect(found.find((m) => m.id === b)?.archived_at).toEqual(NOW);
	});
});

describe('household scoping', () => {
	it("makes another household's meals invisible and unchangeable", async () => {
		const foreign = await createMeal(
			t.db,
			other,
			input({ name: 'Pasta', urls: ['https://a.example'] })
		);
		await t.db.insert(requestedMeal).values({ household_id: other, meal_id: foreign });

		expect(await getMeal(t.db, home, foreign)).toBeUndefined();
		expect(await listMeals(t.db, home)).toEqual([]);
		expect(await listMeals(t.db, home, { archived: true })).toEqual([]);
		expect(await findByNormalizedName(t.db, home, 'Pasta')).toEqual([]);

		expect(await updateMeal(t.db, home, foreign, input({ name: 'Hacked', urls: [] }))).toBe(false);
		expect(await archiveMeal(t.db, home, foreign, NOW)).toBe(false);

		const untouched = (await getMeal(t.db, other, foreign))!;
		expect(untouched).toMatchObject({ name: 'Pasta', archived_at: null });
		expect(untouched.urls).toHaveLength(1);
		expect(
			await t.db.select().from(requestedMeal).where(eq(requestedMeal.meal_id, foreign))
		).toHaveLength(1);

		await archiveMeal(t.db, other, foreign, NOW);
		expect(await restoreMeal(t.db, home, foreign)).toBe(false);
		expect((await getMeal(t.db, other, foreign))!.archived_at).toEqual(NOW);
	});
});
