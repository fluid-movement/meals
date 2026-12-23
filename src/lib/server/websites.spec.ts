import { beforeEach, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { mealSchema } from '#lib/meal-schema.ts';
import { emptyFilters } from '#lib/search-filters.ts';
import { household, mealUrl, website } from './db/schema';
import { exportBackup } from './export';
import { runImport } from './import';
import { archiveMeal, createMeal, restoreMeal, updateMeal } from './meals';
import { listMeals } from './search';
import { useTestDb } from './test/db';
import { getWebsite, listWebsites } from './websites';

const t = useTestDb();
let home: string;
let other: string;

async function addHousehold(name: string): Promise<string> {
	const [row] = await t.db.insert(household).values({ name }).returning();
	return row.id;
}
const input = (name: string, ...urls: string[]) => mealSchema.parse({ name, urls });
const addMeal = (householdId: string, name: string, ...urls: string[]) =>
	createMeal(t.db, householdId, input(name, ...urls));

/** Host, count and the names of the listed meals; the count must be the length of that list. */
async function overview(householdId: string) {
	const out: Record<string, string[]> = {};
	for (const { id, host, meal_count } of await listWebsites(t.db, householdId)) {
		const meals = await listMeals(t.db, householdId, emptyFilters, null, { website_id: id });
		expect(meal_count).toBe(meals.length);
		out[host] = meals.map((m) => m.name);
	}
	return out;
}

beforeEach(async () => {
	home = await addHousehold('Home');
	other = await addHousehold('Other');
});

it('are found from the links, one row per host, and count a meal once', async () => {
	await addMeal(
		home,
		'Suppe',
		'https://www.b.example/1',
		'http://B.example/2',
		'https://a.example'
	);
	await addMeal(home, 'Auflauf', 'https://b.example/3', 'https://m.b.example/3');
	await addMeal(home, 'Ohne Link');
	expect(Object.entries(await overview(home))).toEqual([
		['a.example', ['Suppe']],
		['b.example', ['Auflauf', 'Suppe']],
		['m.b.example', ['Auflauf']]
	]);
	expect(await t.db.select().from(website)).toHaveLength(3);
});

it('follow the links when a meal changes, and are not listed without active meals', async () => {
	const id = await addMeal(home, 'Suppe', 'https://a.example/1', 'https://b.example/1');
	const [{ id: a }] = await listWebsites(t.db, home);
	await updateMeal(t.db, home, id, input('Suppe', 'https://b.example/1', 'https://c.example'));
	expect(await overview(home)).toEqual({ 'b.example': ['Suppe'], 'c.example': ['Suppe'] });
	// The website that comes back is the same one.
	await updateMeal(t.db, home, id, input('Suppe', 'https://a.example/2'));
	expect(await listWebsites(t.db, home)).toEqual([{ id: a, host: 'a.example', meal_count: 1 }]);

	await archiveMeal(t.db, home, id, new Date());
	expect(await overview(home)).toEqual({});
	await restoreMeal(t.db, home, id);
	expect(await overview(home)).toEqual({ 'a.example': ['Suppe'] });
});

it('stay within their household', async () => {
	await addMeal(home, 'Suppe', 'https://a.example');
	await addMeal(other, 'Fremd', 'https://a.example', 'https://b.example');
	expect(await overview(home)).toEqual({ 'a.example': ['Suppe'] });
	const [mine] = await listWebsites(t.db, home);
	expect(await getWebsite(t.db, home, mine.id)).toMatchObject({ host: 'a.example' });
	expect(await getWebsite(t.db, other, mine.id)).toBeUndefined();
	expect(await listMeals(t.db, other, emptyFilters, null, { website_id: mine.id })).toEqual([]);
});

it('come with an import, a merge and a restored backup', async () => {
	await addMeal(home, 'Suppe', 'https://a.example/1');
	const file = JSON.stringify({
		format: 'meal-inspo',
		version: 1,
		meals: [
			{ name: 'Suppe', urls: ['https://b.example/1'] },
			{ name: 'Auflauf', urls: ['https://www.a.example/2'] }
		]
	});
	await runImport(t.db, home, file, { dryRun: false, mode: 'merge' });
	const expected = { 'a.example': ['Auflauf', 'Suppe'], 'b.example': ['Suppe'] };
	expect(await overview(home)).toEqual(expected);

	const backup = JSON.stringify(await exportBackup(t.db, home, new Date()));
	expect(await runImport(t.db, other, backup, { dryRun: false })).toMatchObject({ applied: true });
	expect(await overview(other)).toEqual(expected);
	const links = await t.db.select().from(mealUrl).where(eq(mealUrl.household_id, other));
	expect(links.every((link) => link.website_id !== null)).toBe(true);
});
