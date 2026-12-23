import { beforeEach, describe, expect, it } from 'vitest';
import { eq, sql } from 'drizzle-orm';
import { mealSchema } from '#lib/meal-schema.ts';
import { notesFromMarkdown } from '#lib/notes.ts';
import { emptyFilters, parseSearchFilters, type SearchFilters } from '#lib/search-filters.ts';
import { household, meal, mealTag, tag } from './db/schema';
import { archiveMeal, createMeal } from './meals';
import { listPickerMeals } from './plan';
import { listMeals, SEARCH_LIMIT } from './search';
import { useTestDb } from './test/db';

const t = useTestDb();
let home: string;
let other: string;

async function addHousehold(name: string): Promise<string> {
	const [row] = await t.db.insert(household).values({ name }).returning();
	return row.id;
}

async function addTag(householdId: string, name: string): Promise<string> {
	const [row] = await t.db
		.insert(tag)
		.values({ household_id: householdId, name, normalized: name.toLowerCase() })
		.returning();
	return row.id;
}

async function addMeal(
	householdId: string,
	input: Record<string, unknown>,
	tags: string[] = []
): Promise<string> {
	const id = await createMeal(t.db, householdId, {
		...mealSchema.parse(input),
		notes: input.notes ? notesFromMarkdown(input.notes as string) : undefined
	});
	for (const tagId of tags) {
		await t.db.insert(mealTag).values({ household_id: householdId, meal_id: id, tag_id: tagId });
	}
	return id;
}

const search = async (householdId: string, filters: Partial<SearchFilters>) =>
	(await listMeals(t.db, householdId, { ...emptyFilters, ...filters })).map((m) => m.name);

beforeEach(async () => {
	home = await addHousehold('home');
	other = await addHousehold('other');
});

describe('listMeals', () => {
	it('matches name, notes and umlaut-less input', async () => {
		await addMeal(home, { name: 'Käsespätzle' });
		await addMeal(home, { name: 'Suppe', notes: 'mit Zitronengras' });
		await addMeal(home, { name: 'Pizza' });
		expect(await search(home, { q: 'kasespatzle' })).toEqual(['Käsespätzle']);
		expect(await search(home, { q: 'Käse' })).toEqual(['Käsespätzle']);
		expect(await search(home, { q: 'zitronen' })).toEqual(['Suppe']);
		expect(await search(home, { q: '%' })).toEqual([]);
		expect(await search(home, { q: '_' })).toEqual([]);
	});

	it('folds the notes like the names', async () => {
		await addMeal(home, { name: 'Reste', notes: 'Dazu Spätzle vom Vortag' });
		await addMeal(home, { name: 'Pizza', notes: 'Knusprig' });
		await addMeal(other, { name: 'Fremd', notes: 'Spätzle' });
		for (const q of ['Spaetzle', 'spatzle', 'spätzle', 'SPÄTZLE  vom']) {
			expect(await search(home, { q })).toEqual(['Reste']);
		}
		// Typed dots count: "öl" is not the "ol" in "Vollkorn".
		await addMeal(home, { name: 'Brot', notes: 'Vollkorn' });
		await addMeal(home, { name: 'Salat', notes: 'Olivenöl' });
		expect(await search(home, { q: 'öl' })).toEqual(['Salat']);
	});

	it('combines include and exclude tags', async () => {
		const chicken = await addTag(home, 'Hähnchen');
		const fish = await addTag(home, 'Fisch');
		const rice = await addTag(home, 'Reis');
		await addMeal(home, { name: 'Curry' }, [chicken, rice]);
		await addMeal(home, { name: 'Paella' }, [chicken, fish, rice]);
		await addMeal(home, { name: 'Sushi' }, [fish, rice]);
		expect(await search(home, { inc: [chicken], exc: [fish] })).toEqual(['Curry']);
		expect(await search(home, { inc: [chicken, rice] })).toEqual(['Curry', 'Paella']);
		expect(await search(home, { exc: [fish] })).toEqual(['Curry']);
	});

	it('filters by total time, excluding meals without times only when set', async () => {
		await addMeal(home, { name: 'Schnell', prep_minutes: 5, cook_minutes: 10 });
		await addMeal(home, { name: 'Nur Kochzeit', cook_minutes: 20 });
		await addMeal(home, { name: 'Lang', prep_minutes: 30, cook_minutes: 60 });
		await addMeal(home, { name: 'Ohne Zeit' });
		expect(await search(home, { maxMinutes: 20 })).toEqual(['Nur Kochzeit', 'Schnell']);
		expect(await search(home, {})).toHaveLength(4);
	});

	it('filters by effort (up to) and liked', async () => {
		const easy = await addMeal(home, { name: 'Easy', effort: 1 });
		await addMeal(home, { name: 'Projekt', effort: 3 });
		await addMeal(home, { name: 'Unbekannt' });
		await t.db.update(meal).set({ liked: true }).where(eq(meal.id, easy));
		expect(await search(home, { effort: 2 })).toEqual(['Easy']);
		expect(await search(home, { liked: true })).toEqual(['Easy']);
		expect(await search(home, { effort: 3, liked: true })).toEqual(['Easy']);
	});

	it('returns active or archived meals, never both', async () => {
		const soup = await addTag(home, 'Suppe');
		const old = await addMeal(home, { name: 'Alt', notes: 'Omas Brühe', effort: 1 }, [soup]);
		const older = await addMeal(home, { name: 'Uralt' });
		await addMeal(home, { name: 'Neu', notes: 'Brühe', effort: 1 }, [soup]);
		await addMeal(other, { name: 'Fremd' });
		for (const id of [old, older]) await archiveMeal(t.db, home, id, new Date('2026-12-01'));
		expect(await search(home, {})).toEqual(['Neu']);
		expect(await search(home, { q: 'bruehe' })).toEqual(['Neu']);
		expect(await search(home, { archived: true })).toEqual(['Alt', 'Uralt']);
		expect(await search(home, { archived: true, q: 'bruehe', effort: 2, inc: [soup] })).toEqual([
			'Alt'
		]);
		expect(await search(other, { archived: true })).toEqual([]);
	});

	it('is scoped to the household and ignores foreign tag ids', async () => {
		const mine = await addTag(home, 'Reis');
		const foreign = await addTag(other, 'Reis');
		await addMeal(home, { name: 'Meins' }, [mine]);
		await addMeal(other, { name: 'Fremd' }, [foreign]);
		expect(await search(home, {})).toEqual(['Meins']);
		expect(await search(home, { inc: [foreign] })).toEqual(['Meins']);
		expect(await search(home, { exc: [foreign] })).toEqual(['Meins']);
		expect(await search(home, { inc: [mine] })).toEqual(['Meins']);
		expect(await search(other, { inc: [mine] })).toEqual(['Fremd']);
	});

	it('finds umlaut names with ae/oe/ue transliteration and with umlauts', async () => {
		await addMeal(home, { name: 'Käsespätzle' });
		await addMeal(home, { name: 'Pizza' });
		for (const q of ['Spaetzle', 'Spätzle', 'spätzle']) {
			expect(await search(home, { q })).toEqual(['Käsespätzle']);
		}
	});

	it('finds a one-letter typo fuzzily and lists substring hits before fuzzy-only hits', async () => {
		await addMeal(home, { name: 'Linsensuppe' });
		expect(await search(home, { q: 'Linsensupe' })).toEqual(['Linsensuppe']);

		await t.db.delete(meal);
		await addMeal(home, { name: 'Rote Linsensuppe' });
		await addMeal(home, { name: 'Linsensupe' });
		// 'Linsensupe' sorts before 'Rote Linsensuppe' but is only a fuzzy hit for the query.
		expect(await search(home, { q: 'Linsensuppe' })).toEqual(['Rote Linsensuppe', 'Linsensupe']);
		// A hit in the notes is as exact as one in the name.
		await addMeal(home, { name: 'Zum Aufwärmen', notes: 'Reste der Linsensuppe' });
		expect(await search(home, { q: 'Linsensuppe' })).toEqual([
			'Rote Linsensuppe',
			'Zum Aufwärmen',
			'Linsensupe'
		]);
	});

	it('sorts by folded name, then id', async () => {
		await addMeal(home, { name: 'Pizza' });
		await addMeal(home, { name: 'Öfen-Kartoffeln' });
		await addMeal(home, { name: 'Nudeln' });
		const expected = ['Nudeln', 'Öfen-Kartoffeln', 'Pizza'];
		expect(await search(home, {})).toEqual(expected);
		expect((await listMeals(t.db, home)).map((m) => m.name)).toEqual(expected);
	});

	it('never returns a fuzzy match of another household', async () => {
		await addMeal(home, { name: 'Pizza' });
		await addMeal(other, { name: 'Linsensuppe' });
		expect(await search(home, { q: 'Linsensupe' })).toEqual([]);
		expect(await search(other, { q: 'Linsensupe' })).toEqual(['Linsensuppe']);
	});

	it('caps a search at 200 meals, but no list without text and filters', async () => {
		const many = (kind: string, archived_at: Date | null) =>
			Array.from({ length: 250 }, (_, i) => ({
				household_id: home,
				name: `${kind} ${i}`,
				name_normalized: `${kind.toLowerCase()} ${i}`,
				notes: notesFromMarkdown('Süß'),
				effort: 1,
				archived_at
			}));
		await t.db
			.insert(meal)
			.values([...many('Aktiv', null), ...many('Archiviert', new Date('2026-12-01'))]);
		expect(SEARCH_LIMIT).toBe(200);
		expect(await search(home, {})).toHaveLength(250);
		expect(await search(home, { archived: true })).toHaveLength(250);
		expect(await listPickerMeals(t.db, home)).toHaveLength(250);
		for (const archived of [false, true]) {
			for (const filter of [{ q: 'a' }, { q: 'suess' }, { effort: 1 }]) {
				expect(await search(home, { ...filter, archived })).toHaveLength(200);
			}
		}
		expect(await listMeals(t.db, home, { ...emptyFilters, q: 'suess' }, null)).toHaveLength(250);
	});

	it('answers a combined query on 2000 meals within 100 ms', async () => {
		const tags: string[] = [];
		for (const n of ['Hähnchen', 'Fisch', 'Reis', 'Scharf', 'Suppe'])
			tags.push(await addTag(home, n));
		const rows = Array.from({ length: 2000 }, (_, i) => ({
			id: crypto.randomUUID(),
			household_id: home,
			name: `Gericht ${i} ${i % 7 === 0 ? 'Käse' : 'Gemüse'}`,
			name_normalized: `gericht ${i} ${i % 7 === 0 ? 'kaese' : 'gemuese'}`,
			notes: i % 5 === 0 ? notesFromMarkdown('Mit Soße') : null,
			prep_minutes: i % 40,
			cook_minutes: i % 50
		}));
		await t.db.transaction(async (tx) => {
			await tx.insert(meal).values(rows);
			const links = rows.flatMap((r, i) =>
				tags
					.filter((_, k) => (i + k) % 3 === 0)
					.map((tagId) => ({ household_id: home, meal_id: r.id, tag_id: tagId }))
			);
			for (let i = 0; i < links.length; i += 500) {
				await tx.insert(mealTag).values(links.slice(i, i + 500));
			}
		});
		// Postgres plans from table statistics; Postgres refreshes them on its own in production, but a
		// bulk load into a fresh test table has none yet, so the planner would guess blindly.
		await t.db.execute(sql`analyze meal, meal_tag`);
		const filters = { ...emptyFilters, q: 'käse', inc: [tags[0]], exc: [tags[1]], maxMinutes: 60 };
		const start = performance.now();
		const found = await listMeals(t.db, home, filters);
		const elapsed = performance.now() - start;
		expect(found.length).toBeGreaterThan(0);
		expect(elapsed).toBeLessThan(100);
	});
});

describe('parseSearchFilters', () => {
	it('reads the URL and lets include win over exclude', () => {
		const params = new URLSearchParams(
			'q= Pasta &inc=a&inc=b&exc=b&exc=c&maxMinutes=30&effort=2&liked=1&archived=1'
		);
		expect(parseSearchFilters(params)).toEqual({
			q: 'Pasta',
			inc: ['a', 'b'],
			exc: ['c'],
			maxMinutes: 30,
			effort: 2,
			liked: true,
			archived: true
		});
	});

	it('drops invalid numbers', () => {
		const parsed = parseSearchFilters(new URLSearchParams('maxMinutes=-5&effort=9'));
		expect(parsed.maxMinutes).toBeNull();
		expect(parsed.effort).toBeNull();
	});
});
