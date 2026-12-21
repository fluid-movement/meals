import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { household, meal, mealTag, tag, tagAlias, tagCategory } from './db/schema';
import {
	createCategory,
	createTag,
	deleteCategory,
	deleteTag,
	getMealTags,
	listTags,
	mergeCategories,
	mergeTags,
	renameTag,
	resolveTag,
	setCategory,
	setMealTags,
	suggestDuplicates
} from './tags';
import { createTestDb, type TestDb } from './test/db';

let t: TestDb;
let home: string;
let other: string;

function addHousehold(name: string): string {
	return t.db.insert(household).values({ name }).returning().all()[0].id;
}
function addMeal(householdId: string, name: string): string {
	return t.db
		.insert(meal)
		.values({ household_id: householdId, name, name_normalized: name.toLowerCase() })
		.returning()
		.all()[0].id;
}
const tagId = (householdId: string, name: string) => createTag(t.db, householdId, name)!.id;
const aliasNames = (id: string) =>
	t.db
		.select()
		.from(tagAlias)
		.where(eq(tagAlias.tag_id, id))
		.all()
		.map((a) => a.name)
		.sort();
const mealTagRows = () => t.db.select().from(mealTag).all();
const tagRow = (id: string) => t.db.select().from(tag).where(eq(tag.id, id)).get();

beforeEach(() => {
	t = createTestDb();
	home = addHousehold('Home');
	other = addHousehold('Other');
});
afterEach(() => t.cleanup());

describe('createTag / resolveTag', () => {
	it('returns the existing tag for the same normalized name', () => {
		const a = createTag(t.db, home, 'Käse')!;
		const b = createTag(t.db, home, '  kase ')!;
		expect(b.id).toBe(a.id);
		expect(t.db.select().from(tag).all()).toHaveLength(1);
	});

	it('returns the existing tag when the name equals an alias', () => {
		const a = createTag(t.db, home, 'Tomate')!;
		expect(renameTag(t.db, home, a.id, 'Tomaten')).toBe('ok');
		expect(createTag(t.db, home, 'tomate')!.id).toBe(a.id);
		expect(resolveTag(t.db, home, 'Tomate')?.name).toBe('Tomaten');
		expect(t.db.select().from(tag).all()).toHaveLength(1);
	});

	it('does not resolve across households', () => {
		createTag(t.db, home, 'Pasta');
		expect(resolveTag(t.db, other, 'Pasta')).toBeUndefined();
		expect(createTag(t.db, other, 'Pasta')).toBeDefined();
		expect(t.db.select().from(tag).all()).toHaveLength(2);
	});

	it('rejects blank names and a category of another household', () => {
		const foreign = createCategory(t.db, other, 'Küche')!;
		expect(createTag(t.db, home, '   ')).toBeUndefined();
		expect(createTag(t.db, home, 'Pasta', foreign.id)).toBeUndefined();
		expect(t.db.select().from(tag).all()).toHaveLength(0);
	});
});

describe('renameTag', () => {
	it('keeps the old name as an alias', () => {
		const id = tagId(home, 'Nudel');
		expect(renameTag(t.db, home, id, 'Pasta')).toBe('ok');
		expect(tagRow(id)).toMatchObject({ name: 'Pasta', normalized: 'pasta' });
		expect(aliasNames(id)).toEqual(['Nudel']);
		expect(resolveTag(t.db, home, 'nudel')!.id).toBe(id);
	});

	it('refuses a name that belongs to another tag or alias', () => {
		const a = tagId(home, 'Pasta');
		const b = tagId(home, 'Reis');
		renameTag(t.db, home, b, 'Basmati');
		expect(renameTag(t.db, home, a, 'basmati')).toBe('conflict');
		expect(renameTag(t.db, home, a, 'Reis')).toBe('conflict');
		expect(renameTag(t.db, home, a, ' ')).toBe('blank');
	});

	it('only changes the display name for a case change and drops an alias reused as name', () => {
		const id = tagId(home, 'pasta');
		renameTag(t.db, home, id, 'Pasta');
		expect(aliasNames(id)).toEqual([]);
		renameTag(t.db, home, id, 'Nudeln');
		renameTag(t.db, home, id, 'Pasta');
		expect(aliasNames(id)).toEqual(['Nudeln']);
	});

	it('does not touch tags of another household', () => {
		const id = tagId(other, 'Pasta');
		expect(renameTag(t.db, home, id, 'Reis')).toBe('not_found');
		expect(tagRow(id)!.name).toBe('Pasta');
	});
});

describe('mergeTags', () => {
	it('repoints meals without duplicates, moves aliases and aliases the old name', () => {
		const source = tagId(home, 'Nudel');
		const target = tagId(home, 'Pasta');
		renameTag(t.db, home, source, 'Nudeln'); // alias "Nudel" on source
		const both = addMeal(home, 'Beide');
		const onlySource = addMeal(home, 'Nur Quelle');
		setMealTags(t.db, home, both, [source, target]);
		setMealTags(t.db, home, onlySource, [source]);

		expect(mergeTags(t.db, home, source, target)).toBe(true);

		expect(tagRow(source)).toBeUndefined();
		const rows = mealTagRows();
		expect(rows).toHaveLength(2);
		expect(rows.every((r) => r.tag_id === target)).toBe(true);
		expect(new Set(rows.map((r) => r.meal_id))).toEqual(new Set([both, onlySource]));
		expect(aliasNames(target)).toEqual(['Nudel', 'Nudeln']);
		expect(resolveTag(t.db, home, 'nudel')!.id).toBe(target);
	});

	it('gives the survivor the category only if it has none', () => {
		const cat = createCategory(t.db, home, 'Hauptzutat')!;
		const other2 = createCategory(t.db, home, 'Küche')!;
		const a = tagId(home, 'A-Tag');
		const b = tagId(home, 'B-Tag');
		const c = tagId(home, 'C-Tag');
		setCategory(t.db, home, a, cat.id);
		mergeTags(t.db, home, a, b);
		expect(tagRow(b)!.category_id).toBe(cat.id);
		setCategory(t.db, home, c, other2.id);
		mergeTags(t.db, home, c, b);
		expect(tagRow(b)!.category_id).toBe(cat.id);
	});

	it("rejects another household's tag on either side and changes nothing", () => {
		const mine = tagId(home, 'Pasta');
		const foreign = tagId(other, 'Reis');
		const m = addMeal(home, 'Gericht');
		setMealTags(t.db, home, m, [mine]);
		expect(mergeTags(t.db, home, mine, foreign)).toBe(false);
		expect(mergeTags(t.db, home, foreign, mine)).toBe(false);
		expect(mergeTags(t.db, home, mine, mine)).toBe(false);
		expect(t.db.select().from(tag).all()).toHaveLength(2);
		expect(mealTagRows()).toHaveLength(1);
		expect(t.db.select().from(tagAlias).all()).toHaveLength(0);
	});
});

describe('setMealTags / listTags / deleteTag', () => {
	it('replaces the tags of a meal and counts them', () => {
		const a = tagId(home, 'A-Tag');
		const b = tagId(home, 'B-Tag');
		const m = addMeal(home, 'Gericht');
		expect(setMealTags(t.db, home, m, [a, b, a])).toBe(true);
		expect(setMealTags(t.db, home, m, [b])).toBe(true);
		expect(getMealTags(t.db, home, m).map((x) => x.id)).toEqual([b]);
		expect(listTags(t.db, home).find((x) => x.id === b)!.meal_count).toBe(1);
	});

	it('rejects foreign tag or meal ids without changing anything', () => {
		const mine = tagId(home, 'Pasta');
		const foreign = tagId(other, 'Reis');
		const m = addMeal(home, 'Gericht');
		const foreignMeal = addMeal(other, 'Fremd');
		setMealTags(t.db, home, m, [mine]);
		expect(setMealTags(t.db, home, m, [mine, foreign])).toBe(false);
		expect(setMealTags(t.db, home, foreignMeal, [mine])).toBe(false);
		expect(getMealTags(t.db, home, m).map((x) => x.id)).toEqual([mine]);
		expect(getMealTags(t.db, other, m)).toEqual([]);
	});

	it('deletes a tag with its links, only inside the household', () => {
		const id = tagId(home, 'Pasta');
		renameTag(t.db, home, id, 'Nudeln');
		setMealTags(t.db, home, addMeal(home, 'G'), [id]);
		expect(deleteTag(t.db, other, id)).toBe(false);
		expect(deleteTag(t.db, home, id)).toBe(true);
		expect(t.db.select().from(tag).all()).toHaveLength(0);
		expect(mealTagRows()).toHaveLength(0);
		expect(t.db.select().from(tagAlias).all()).toHaveLength(0);
	});

	it('lists only the household tags', () => {
		tagId(home, 'Pasta');
		tagId(other, 'Reis');
		expect(listTags(t.db, home).map((x) => x.name)).toEqual(['Pasta']);
	});
});

describe('categories', () => {
	it('createCategory returns the existing one for the same normalized name', () => {
		const a = createCategory(t.db, home, 'Küche')!;
		expect(createCategory(t.db, home, ' kuche ')!.id).toBe(a.id);
		expect(createCategory(t.db, other, 'Küche')!.id).not.toBe(a.id);
	});

	it('merge moves the tags and removes the source category', () => {
		const src = createCategory(t.db, home, 'Zutat')!;
		const dst = createCategory(t.db, home, 'Hauptzutat')!;
		const a = createTag(t.db, home, 'Reis', src.id)!;
		const b = createTag(t.db, home, 'Huhn', dst.id)!;
		expect(mergeCategories(t.db, home, src.id, dst.id)).toBe(true);
		expect(tagRow(a.id)!.category_id).toBe(dst.id);
		expect(tagRow(b.id)!.category_id).toBe(dst.id);
		expect(
			t.db
				.select()
				.from(tagCategory)
				.all()
				.map((c) => c.id)
		).toEqual([dst.id]);
	});

	it('delete nulls the category of its tags but keeps them', () => {
		const cat = createCategory(t.db, home, 'Küche')!;
		const a = createTag(t.db, home, 'Italienisch', cat.id)!;
		expect(deleteCategory(t.db, home, cat.id)).toBe(true);
		expect(tagRow(a.id)!.category_id).toBeNull();
		expect(t.db.select().from(tagCategory).all()).toHaveLength(0);
	});

	it("rejects another household's categories", () => {
		const mine = createCategory(t.db, home, 'Küche')!;
		const foreign = createCategory(t.db, other, 'Zutat')!;
		const a = tagId(home, 'Reis');
		expect(mergeCategories(t.db, home, mine.id, foreign.id)).toBe(false);
		expect(mergeCategories(t.db, home, foreign.id, mine.id)).toBe(false);
		expect(deleteCategory(t.db, home, foreign.id)).toBe(false);
		expect(setCategory(t.db, home, a, foreign.id)).toBe(false);
		expect(t.db.select().from(tagCategory).all()).toHaveLength(2);
	});
});

describe('suggestDuplicates', () => {
	const pairs = (names: string[]) =>
		suggestDuplicates(names.map((name) => ({ name }))).map((s) => [s.a.name, s.b.name]);

	it('catches German plural endings', () => {
		expect(pairs(['Tomate', 'Tomaten'])).toEqual([['Tomate', 'Tomaten']]);
		expect(pairs(['Nudel', 'Nudeln'])).toEqual([['Nudel', 'Nudeln']]);
		expect(pairs(['Gurke', 'Gurken'])).toHaveLength(1);
		expect(pairs(['Salat', 'Salate'])).toHaveLength(1);
		expect(pairs(['Wrap', 'Wraps'])).toHaveLength(1);
		expect(pairs(['Eintopf', 'Eintopfer'])).toHaveLength(1);
	});

	it('catches umlaut variants', () => {
		expect(pairs(['Käse', 'Kase'])).toEqual([['Käse', 'Kase']]);
		expect(pairs(['Gemüse', 'Gemuse'])).toHaveLength(1);
	});

	it('catches small typos on longer names only', () => {
		expect(pairs(['Spaghetti', 'Spagetti'])).toHaveLength(1);
		expect(pairs(['Reis', 'Reh'])).toEqual([]);
		expect(pairs(['Suppe', 'Brot'])).toEqual([]);
	});
});
