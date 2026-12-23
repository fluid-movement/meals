import { beforeEach, describe, expect, it } from 'vitest';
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
	renameCategory,
	resolveTag,
	setMealTags,
	suggestDuplicates,
	updateTag
} from './tags';
import { useTestDb } from './test/db';

const t = useTestDb();
let home: string;
let other: string;

async function addHousehold(name: string): Promise<string> {
	const [row] = await t.db.insert(household).values({ name }).returning();
	return row.id;
}
async function addMeal(householdId: string, name: string): Promise<string> {
	const [row] = await t.db
		.insert(meal)
		.values({ household_id: householdId, name, name_normalized: name.toLowerCase() })
		.returning();
	return row.id;
}
const tagId = async (householdId: string, name: string) =>
	(await createTag(t.db, householdId, name))!.id;
const aliasNames = async (id: string) =>
	(await t.db.select().from(tagAlias).where(eq(tagAlias.tag_id, id))).map((a) => a.name).sort();
const mealTagRows = () => t.db.select().from(mealTag);
const tagRow = async (id: string) => (await t.db.select().from(tag).where(eq(tag.id, id)))[0];

/** Changes only the name, or only the category, as the dialog does with the other field unchanged. */
const rename = async (householdId: string, id: string, name: string) =>
	updateTag(t.db, householdId, id, { name, category_id: (await tagRow(id)).category_id });
const setCategory = async (householdId: string, id: string, category_id: string | null) =>
	updateTag(t.db, householdId, id, { name: (await tagRow(id)).name, category_id });

beforeEach(async () => {
	home = await addHousehold('Home');
	other = await addHousehold('Other');
});

describe('createTag / resolveTag', () => {
	it('returns the existing tag for the same normalized name', async () => {
		const a = (await createTag(t.db, home, 'Käse'))!;
		const b = (await createTag(t.db, home, '  kaese '))!;
		expect(b.id).toBe(a.id);
		expect(await t.db.select().from(tag)).toHaveLength(1);
	});

	it('returns the existing tag when the name equals an alias', async () => {
		const a = (await createTag(t.db, home, 'Tomate'))!;
		expect(await rename(home, a.id, 'Tomaten')).toEqual({ ok: true });
		expect((await createTag(t.db, home, 'tomate'))!.id).toBe(a.id);
		expect((await resolveTag(t.db, home, 'Tomate'))?.name).toBe('Tomaten');
		expect(await t.db.select().from(tag)).toHaveLength(1);
	});

	it('does not resolve across households', async () => {
		await createTag(t.db, home, 'Pasta');
		expect(await resolveTag(t.db, other, 'Pasta')).toBeUndefined();
		expect(await createTag(t.db, other, 'Pasta')).toBeDefined();
		expect(await t.db.select().from(tag)).toHaveLength(2);
	});

	it('rejects blank names and a category of another household', async () => {
		const foreign = (await createCategory(t.db, other, 'Küche'))!;
		expect(await createTag(t.db, home, '   ')).toBeUndefined();
		expect(await createTag(t.db, home, 'Pasta', foreign.id)).toBeUndefined();
		expect(await t.db.select().from(tag)).toHaveLength(0);
	});
});

describe('updateTag', () => {
	it('keeps the old name as an alias', async () => {
		const id = await tagId(home, 'Nudel');
		expect(await rename(home, id, 'Pasta')).toEqual({ ok: true });
		expect(await tagRow(id)).toMatchObject({ name: 'Pasta', normalized: 'pasta' });
		expect(await aliasNames(id)).toEqual(['Nudel']);
		expect((await resolveTag(t.db, home, 'nudel'))!.id).toBe(id);
	});

	it('refuses a name that belongs to another tag or alias', async () => {
		const a = await tagId(home, 'Pasta');
		const b = await tagId(home, 'Reis');
		await rename(home, b, 'Basmati');
		expect(await rename(home, a, 'basmati')).toEqual({ ok: false, reason: 'name_taken' });
		expect(await rename(home, a, 'Reis')).toEqual({ ok: false, reason: 'name_taken' });
		expect(await rename(home, a, ' ')).toEqual({ ok: false, reason: 'blank' });
	});

	it('only changes the display name for a case change and drops an alias reused as name', async () => {
		const id = await tagId(home, 'pasta');
		await rename(home, id, 'Pasta');
		expect(await aliasNames(id)).toEqual([]);
		await rename(home, id, 'Nudeln');
		await rename(home, id, 'Pasta');
		expect(await aliasNames(id)).toEqual(['Nudeln']);
	});

	it('changes neither name nor category when the category is unknown', async () => {
		const category = (await createCategory(t.db, home, 'Zutat'))!;
		const id = (await createTag(t.db, home, 'Nudel', category.id))!.id;
		expect(await updateTag(t.db, home, id, { name: 'Pasta', category_id: 'gone' })).toEqual({
			ok: false,
			reason: 'not_found'
		});
		expect(await tagRow(id)).toMatchObject({ name: 'Nudel', category_id: category.id });
		expect(await aliasNames(id)).toEqual([]);
	});

	it('does not touch tags of another household', async () => {
		const id = await tagId(other, 'Pasta');
		expect(await rename(home, id, 'Reis')).toEqual({ ok: false, reason: 'not_found' });
		expect((await tagRow(id)).name).toBe('Pasta');
	});
});

describe('mergeTags', () => {
	it('repoints meals without duplicates, moves aliases and aliases the old name', async () => {
		const source = await tagId(home, 'Nudel');
		const target = await tagId(home, 'Pasta');
		await rename(home, source, 'Nudeln'); // alias "Nudel" on source
		const both = await addMeal(home, 'Beide');
		const onlySource = await addMeal(home, 'Nur Quelle');
		await setMealTags(t.db, home, both, [source, target]);
		await setMealTags(t.db, home, onlySource, [source]);

		expect(await mergeTags(t.db, home, source, target)).toBe(true);

		expect(await tagRow(source)).toBeUndefined();
		const rows = await mealTagRows();
		expect(rows).toHaveLength(2);
		expect(rows.every((r) => r.tag_id === target)).toBe(true);
		expect(new Set(rows.map((r) => r.meal_id))).toEqual(new Set([both, onlySource]));
		expect(await aliasNames(target)).toEqual(['Nudel', 'Nudeln']);
		expect((await resolveTag(t.db, home, 'nudel'))!.id).toBe(target);
	});

	it('gives the survivor the category only if it has none', async () => {
		const cat = (await createCategory(t.db, home, 'Hauptzutat'))!;
		const other2 = (await createCategory(t.db, home, 'Küche'))!;
		const a = await tagId(home, 'A-Tag');
		const b = await tagId(home, 'B-Tag');
		const c = await tagId(home, 'C-Tag');
		await setCategory(home, a, cat.id);
		await mergeTags(t.db, home, a, b);
		expect((await tagRow(b)).category_id).toBe(cat.id);
		await setCategory(home, c, other2.id);
		await mergeTags(t.db, home, c, b);
		expect((await tagRow(b)).category_id).toBe(cat.id);
	});

	it("rejects another household's tag on either side and changes nothing", async () => {
		const mine = await tagId(home, 'Pasta');
		const foreign = await tagId(other, 'Reis');
		const m = await addMeal(home, 'Gericht');
		await setMealTags(t.db, home, m, [mine]);
		expect(await mergeTags(t.db, home, mine, foreign)).toBe(false);
		expect(await mergeTags(t.db, home, foreign, mine)).toBe(false);
		expect(await mergeTags(t.db, home, mine, mine)).toBe(false);
		expect(await t.db.select().from(tag)).toHaveLength(2);
		expect(await mealTagRows()).toHaveLength(1);
		expect(await t.db.select().from(tagAlias)).toHaveLength(0);
	});
});

describe('setMealTags / listTags / deleteTag', () => {
	it('replaces the tags of a meal and counts them', async () => {
		const a = await tagId(home, 'A-Tag');
		const b = await tagId(home, 'B-Tag');
		const m = await addMeal(home, 'Gericht');
		expect(await setMealTags(t.db, home, m, [a, b, a])).toBe(true);
		expect(await setMealTags(t.db, home, m, [b])).toBe(true);
		expect((await getMealTags(t.db, home, m)).map((x) => x.id)).toEqual([b]);
		expect((await listTags(t.db, home)).find((x) => x.id === b)!.meal_count).toBe(1);
	});

	it('leaves out unknown and foreign tag ids and refuses a foreign meal', async () => {
		const mine = await tagId(home, 'Pasta');
		const foreign = await tagId(other, 'Reis');
		const m = await addMeal(home, 'Gericht');
		const foreignMeal = await addMeal(other, 'Fremd');
		expect(await setMealTags(t.db, home, m, [mine, foreign, 'gone'])).toBe(true);
		expect(await setMealTags(t.db, home, foreignMeal, [mine])).toBe(false);
		expect((await getMealTags(t.db, home, m)).map((x) => x.id)).toEqual([mine]);
		expect(await getMealTags(t.db, other, m)).toEqual([]);
	});

	it('deletes a tag with its links, only inside the household', async () => {
		const id = await tagId(home, 'Pasta');
		await rename(home, id, 'Nudeln');
		await setMealTags(t.db, home, await addMeal(home, 'G'), [id]);
		expect(await deleteTag(t.db, other, id)).toBe(false);
		expect(await deleteTag(t.db, home, id)).toBe(true);
		expect(await t.db.select().from(tag)).toHaveLength(0);
		expect(await mealTagRows()).toHaveLength(0);
		expect(await t.db.select().from(tagAlias)).toHaveLength(0);
	});

	it('counts active and archived meals of the household', async () => {
		const id = await tagId(home, 'Pasta');
		const empty = await tagId(home, 'Leer');
		const foreign = await tagId(other, 'Pasta');
		for (const name of ['A', 'B', 'C']) {
			await setMealTags(t.db, home, await addMeal(home, name), [id]);
		}
		await setMealTags(t.db, other, await addMeal(other, 'D'), [foreign]);
		await t.db.update(meal).set({ archived_at: new Date() }).where(eq(meal.name, 'A'));
		await t.db.update(meal).set({ archived_at: new Date() }).where(eq(meal.name, 'D'));
		const counts = (await listTags(t.db, home)).map((x) => [x.id, x.meal_count, x.archived_count]);
		expect(counts).toEqual([
			[empty, 0, 0],
			[id, 3, 1]
		]);
	});

	it('lists only the household tags', async () => {
		await tagId(home, 'Pasta');
		await tagId(other, 'Reis');
		expect((await listTags(t.db, home)).map((x) => x.name)).toEqual(['Pasta']);
	});
});

describe('categories', () => {
	it('createCategory returns the existing one for the same normalized name', async () => {
		const a = (await createCategory(t.db, home, 'Küche'))!;
		expect((await createCategory(t.db, home, ' kueche '))!.id).toBe(a.id);
		expect((await createCategory(t.db, other, 'Küche'))!.id).not.toBe(a.id);
	});

	it('rename refuses a blank or taken name and a foreign category', async () => {
		const { id } = (await createCategory(t.db, home, 'Zutat'))!;
		await createCategory(t.db, home, 'Küche');
		expect(await renameCategory(t.db, home, id, ' ')).toEqual({ ok: false, reason: 'blank' });
		expect(await renameCategory(t.db, home, id, 'kueche')).toEqual({
			ok: false,
			reason: 'name_taken'
		});
		expect(await renameCategory(t.db, other, id, 'Neu')).toEqual({
			ok: false,
			reason: 'not_found'
		});
		expect(await renameCategory(t.db, home, id, 'Hauptzutat')).toEqual({ ok: true });
	});

	it('merge moves the tags and removes the source category', async () => {
		const src = (await createCategory(t.db, home, 'Zutat'))!;
		const dst = (await createCategory(t.db, home, 'Hauptzutat'))!;
		const a = (await createTag(t.db, home, 'Reis', src.id))!;
		const b = (await createTag(t.db, home, 'Huhn', dst.id))!;
		expect(await mergeCategories(t.db, home, src.id, dst.id)).toBe(true);
		expect((await tagRow(a.id)).category_id).toBe(dst.id);
		expect((await tagRow(b.id)).category_id).toBe(dst.id);
		expect((await t.db.select().from(tagCategory)).map((c) => c.id)).toEqual([dst.id]);
	});

	it('delete nulls the category of its tags but keeps them', async () => {
		const cat = (await createCategory(t.db, home, 'Küche'))!;
		const a = (await createTag(t.db, home, 'Italienisch', cat.id))!;
		expect(await deleteCategory(t.db, home, cat.id)).toBe(true);
		expect((await tagRow(a.id)).category_id).toBeNull();
		expect(await t.db.select().from(tagCategory)).toHaveLength(0);
	});

	it("rejects another household's categories", async () => {
		const mine = (await createCategory(t.db, home, 'Küche'))!;
		const foreign = (await createCategory(t.db, other, 'Zutat'))!;
		const a = await tagId(home, 'Reis');
		expect(await mergeCategories(t.db, home, mine.id, foreign.id)).toBe(false);
		expect(await mergeCategories(t.db, home, foreign.id, mine.id)).toBe(false);
		expect(await deleteCategory(t.db, home, foreign.id)).toBe(false);
		expect(await setCategory(home, a, foreign.id)).toEqual({ ok: false, reason: 'not_found' });
		expect(await t.db.select().from(tagCategory)).toHaveLength(2);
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
		expect(pairs(['Käse', 'Kaese'])).toEqual([['Käse', 'Kaese']]);
		expect(pairs(['Gemüse', 'Gemuse'])).toHaveLength(1);
	});

	it('catches small typos on longer names only', () => {
		expect(pairs(['Spaghetti', 'Spagetti'])).toHaveLength(1);
		expect(pairs(['Reis', 'Reh'])).toEqual([]);
		expect(pairs(['Suppe', 'Brot'])).toEqual([]);
	});
});
