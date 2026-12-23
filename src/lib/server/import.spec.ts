import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { asc, eq, sql } from 'drizzle-orm';
import { de, t as text } from '#lib/i18n/de.ts';
import { MAX_IMPORT_BYTES, MAX_MEALS, type BackupFile } from '#lib/import-export/schema.ts';
import { mealSchema } from '#lib/meal-schema.ts';
import { notesFromMarkdown, notesText } from '#lib/notes.ts';
import { emptyFilters } from '#lib/search-filters.ts';
import {
	household,
	meal,
	mealUrl,
	plannedItem,
	requestedMeal,
	tag,
	tagAlias,
	tagCategory,
	user
} from './db/schema';
import { createBook, listBooks } from './books';
import { createDb } from './db/index';
import { exportBackup, exportMeals } from './export';
import { importModes, runImport, type ImportMode } from './import';
import { archiveMeal, createMeal, getMeal, setLiked } from './meals';
import { emptyMealForm, mealToFormValues, validateMealForm } from './meal-form';
import { saveMeal } from './meal-save';
import { createPlannedItem } from './plan';
import { requestMeal } from './requests';
import { listMeals } from './search';
import {
	addTagAlias,
	applyPickedTags,
	createCategory,
	createTag,
	getMealTags,
	mergeTags,
	updateTag
} from './tags';
import { useTestDb } from './test/db';
import { placeholderAddress } from './username';

const fixture = (name: string) =>
	readFileSync(new URL(`../import-export/fixtures/${name}`, import.meta.url), 'utf8');

const t = useTestDb();
let home: string;
let other: string;

async function addHousehold(name: string): Promise<string> {
	const [h] = await t.db.insert(household).values({ name }).returning();
	return h.id;
}

async function addUser(householdId: string, name: string): Promise<string> {
	const id = crypto.randomUUID();
	await t.db
		.insert(user)
		.values({ id, name, username: id, email: placeholderAddress(id), household_id: householdId });
	return id;
}

const addMeal = (householdId: string, input: Record<string, unknown>) =>
	createMeal(t.db, householdId, {
		...mealSchema.parse(input),
		notes: input.notes ? notesFromMarkdown(input.notes as string) : undefined
	});

async function addBook(householdId: string, title: string, author: string | null = null) {
	const result = await createBook(t.db, householdId, { title, author });
	if (!result.ok) throw new Error(result.reason);
	return result.book.id;
}

/** The cookbooks without their ids. */
const booksOf = async (householdId: string) =>
	(await listBooks(t.db, householdId)).map((b) => [b.title, b.author, b.meal_count]);

const mealsOf = (householdId: string) =>
	t.db
		.select()
		.from(meal)
		.where(eq(meal.household_id, householdId))
		.orderBy(asc(meal.name_normalized));

const tagNames = async (householdId: string, mealId: string) =>
	(await getMealTags(t.db, householdId, mealId)).map((x) => x.name);

const urlsOf = async (householdId: string, mealId: string) =>
	(await getMeal(t.db, householdId, mealId))!.urls.map((u) => u.url);

const agentFile = (meals: unknown[]) => JSON.stringify({ format: 'meal-inspo', version: 1, meals });

beforeEach(async () => {
	home = await addHousehold('home');
	other = await addHousehold('other');
});

describe('full backup round trip', () => {
	it('restores everything into an empty household with new ids and no users', async () => {
		const anna = await addUser(home, 'Anna');
		const lasagne = await addMeal(home, {
			name: 'Omas Lasagne',
			urls: ['https://example.com/lasagne', 'https://example.org/l2'],
			book_id: await addBook(home, 'Omas Kochbuch', 'Oma'),
			book_page: '58',
			effort: 3
		});
		await addBook(home, 'Noch ungenutzt', 'Anna');
		const soup = await addMeal(home, { name: 'Alte Suppe', notes: 'Winter' });
		const cuisine = (await createCategory(t.db, home, 'Küche'))!;
		await applyPickedTags(t.db, home, lasagne, [
			{ id: null, name: 'Italien', category_id: cuisine.id },
			{ id: null, name: 'Nudeln', category_id: null }
		]);
		await applyPickedTags(t.db, home, soup, [{ id: null, name: 'Suppe', category_id: null }]);
		const italien = (await getMealTags(t.db, home, lasagne)).find((x) => x.name === 'Italien')!;
		// "Italien" becomes an alias
		await updateTag(t.db, home, italien.id, { name: 'Italienisch', category_id: cuisine.id });
		await setLiked(t.db, home, lasagne, true);
		expect(
			(await createPlannedItem(t.db, home, { date: '2026-11-10', slot: 'lunch', meal_id: soup })).ok
		).toBe(true);
		await archiveMeal(t.db, home, soup, new Date('2026-12-01T10:00:00Z'));
		await requestMeal(t.db, home, lasagne, anna, 'Bald bitte!');
		await createPlannedItem(t.db, home, {
			date: '2026-12-22',
			slot: 'dinner',
			meal_id: lasagne,
			note: 'doppelt',
			cook_user_id: anna
		});

		const file = JSON.stringify(await exportBackup(t.db, home, new Date('2026-12-21T09:00:00Z')));
		const report = await runImport(t.db, other, file, { dryRun: false });
		expect(report).toMatchObject({ ok: true, kind: 'backup', applied: true, error: null });

		const restored = await mealsOf(other);
		expect(restored.map((m) => m.name)).toEqual(['Alte Suppe', 'Omas Lasagne']);
		const [newSoup, newLasagne] = restored;
		expect([newSoup.id, newLasagne.id]).not.toContain(lasagne);
		expect([newSoup.id, newLasagne.id]).not.toContain(soup);
		expect(newLasagne).toMatchObject({
			liked: true,
			archived_at: null,
			book_page: '58',
			effort: 3
		});
		expect((await getMeal(t.db, other, newLasagne.id))!.book!.title).toBe('Omas Kochbuch');
		expect(await booksOf(other)).toEqual([
			['Noch ungenutzt', 'Anna', 0],
			['Omas Kochbuch', 'Oma', 1]
		]);
		expect(newSoup.archived_at).toEqual(new Date('2026-12-01T10:00:00Z'));
		expect(newSoup.created_at).toEqual((await mealsOf(home))[0].created_at);
		expect(await urlsOf(other, newLasagne.id)).toEqual([
			'https://example.com/lasagne',
			'https://example.org/l2'
		]);
		expect(await tagNames(other, newLasagne.id)).toEqual(['Italienisch', 'Nudeln']);
		expect(await tagNames(other, newSoup.id)).toEqual(['Suppe']);

		const restoredTag = await t.db.select().from(tag).where(eq(tag.household_id, other));
		const [category] = await t.db
			.select()
			.from(tagCategory)
			.where(eq(tagCategory.household_id, other));
		expect(category.name).toBe('Küche');
		expect(category.id).not.toBe(cuisine.id);
		expect(restoredTag.find((x) => x.name === 'Italienisch')!.category_id).toBe(category.id);
		const aliases = await t.db.select().from(tagAlias).where(eq(tagAlias.household_id, other));
		expect(aliases.map((a) => a.name)).toEqual(['Italien']);
		expect(aliases[0].tag_id).toBe(restoredTag.find((x) => x.name === 'Italienisch')!.id);

		const requests = await t.db
			.select()
			.from(requestedMeal)
			.where(eq(requestedMeal.household_id, other));
		expect(requests).toEqual([
			expect.objectContaining({ meal_id: newLasagne.id, note: 'Bald bitte!', requested_by: null })
		]);
		const items = await t.db
			.select()
			.from(plannedItem)
			.where(eq(plannedItem.household_id, other))
			.orderBy(asc(plannedItem.date));
		expect(items).toEqual([
			expect.objectContaining({
				date: '2026-11-10',
				slot: 'lunch',
				meal_id: newSoup.id,
				cook_user_id: null
			}),
			expect.objectContaining({
				date: '2026-12-22',
				slot: 'dinner',
				meal_id: newLasagne.id,
				note: 'doppelt',
				cook_user_id: null
			})
		]);
		// The source household is untouched.
		expect(await mealsOf(home)).toHaveLength(2);
	});

	it('restores the backup fixture with remapped references', async () => {
		const report = await runImport(t.db, home, fixture('backup.json'), { dryRun: false });
		expect(report.ok).toBe(true);
		expect(report.backup).toEqual({
			books: 2,
			categories: 1,
			tags: 2,
			aliases: 1,
			requests: 1,
			planned_items: 2
		});
		const ids = (await mealsOf(home)).map((m) => m.id);
		expect(ids).not.toContain('m1');
		const items = await t.db.select().from(plannedItem).where(eq(plannedItem.household_id, home));
		expect(items.every((i) => ids.includes(i.meal_id))).toBe(true);
	});

	it('refuses a backup into a household that already has meals and writes nothing', async () => {
		await addMeal(home, { name: 'Schon da' });
		for (const dryRun of [true, false]) {
			const report = await runImport(t.db, home, fixture('backup.json'), { dryRun });
			expect(report).toMatchObject({ ok: false, applied: false, error: de.data.errors.notEmpty });
		}
		expect((await mealsOf(home)).map((m) => m.name)).toEqual(['Schon da']);
		expect(await t.db.select().from(tag)).toEqual([]);
		expect(await t.db.select().from(plannedItem)).toEqual([]);
	});

	it('reports broken references per row and writes nothing', async () => {
		const file = JSON.parse(fixture('backup.json')) as BackupFile;
		file.planned_items[0].meal_id = 'missing';
		file.meals[1].tag_ids = ['nope'];
		const report = await runImport(t.db, home, JSON.stringify(file), { dryRun: false });
		expect(report.ok).toBe(false);
		expect(report.errors.map((e) => [e.section, e.index])).toEqual([
			['meals', 1],
			['planned_items', 0]
		]);
		expect(await mealsOf(home)).toEqual([]);
	});
});

describe('notes', () => {
	const recipe = [
		'## Teig',
		'- 200 g **Mehl**\n  1. *sieben*\n  2. **ruhen *lassen***',
		'3. [Video](https://example.com/v?a=1&b=2)\n4. Kneten',
		'Erste Zeile\nzweite Zeile'
	].join('\n\n');

	it('are stored, found, exported in a backup and restored unchanged', async () => {
		const notes = notesFromMarkdown(recipe);
		const values = { ...emptyMealForm({ name: 'Brot' }), notes: JSON.stringify(notes) };
		const form = validateMealForm(values, []);
		if (!form.ok) throw new Error('refused');
		const id = await createMeal(t.db, home, form.data);
		const stored = (await getMeal(t.db, home, id))!;
		expect(stored.notes).toEqual(notes);
		expect(JSON.parse(mealToFormValues(stored).notes)).toEqual(notes);
		const found = await listMeals(t.db, home, { ...emptyFilters, q: 'kneten' });
		expect(found.map((m) => m.id)).toEqual([id]);

		const file = JSON.stringify(await exportBackup(t.db, home, new Date()));
		await runImport(t.db, other, file, { dryRun: false });
		expect((await mealsOf(other))[0].notes).toEqual(notes);
		// The same notes again are no conflict.
		const again = await runImport(t.db, home, agentFile([{ name: 'Brot', notes: recipe }]));
		expect(again.rows[0]).toMatchObject({ status: 'duplicate', conflicts: [] });
	});

	it('arrive from a meals file as text where the editor has no format', async () => {
		const table = '| Mehl | Wasser |\n| --- | --- |\n| 200 g | 1 l |';
		const html = '<div>Erst <b onclick="x()">rühren</b></div>';
		const file = agentFile([{ name: 'Brot', notes: `## Teig\n\n${table}\n\n${html}` }]);
		await runImport(t.db, home, file, { dryRun: false });
		const [{ notes }] = await mealsOf(home);
		expect(notes?.content?.map((node) => node.type)).toEqual(['heading', 'paragraph', 'paragraph']);
		expect(notesText(notes)).toBe(`Teig\n${table}\n${html}`);
	});
});

describe('agent import', () => {
	it('dry run lists new, duplicate and conflict rows without writing', async () => {
		const lasagne = await addMeal(home, { name: 'omas lasagne', notes: 'Andere Notiz' });
		const goulash = await addMeal(home, {
			name: 'Gulasch',
			urls: ['https://www.example.com/linsen/']
		});
		const report = await runImport(t.db, home, fixture('meals.json'));
		expect(report).toMatchObject({ ok: true, kind: 'meals', dryRun: true, applied: false });
		expect(report.rows.map((r) => [r.name, r.status, r.action])).toEqual([
			['Omas Lasagne', 'conflict', 'skip'],
			['Linsensuppe', 'conflict', 'skip']
		]);
		expect(report.rows[0].match).toEqual({
			kind: 'existing',
			id: lasagne,
			name: 'omas lasagne',
			archived: false
		});
		expect(report.rows[0].conflicts).toEqual(['notes']);
		expect(report.rows[1].match).toEqual({
			kind: 'link',
			id: goulash,
			name: 'Gulasch',
			archived: false
		});

		const fresh = await runImport(t.db, other, fixture('meals.json'));
		expect(fresh.counts).toEqual({ new: 2, duplicate: 0, conflict: 0 });
		expect(fresh.newTags).toEqual(['Nudeln', 'Italienisch', 'Suppe']);
		expect(await mealsOf(home)).toHaveLength(2);
		expect(await mealsOf(other)).toEqual([]);
		expect(await t.db.select().from(tag)).toEqual([]);
	});

	it('creates meals with URLs, tags and categories, resolving tags through aliases', async () => {
		const seed = await addMeal(home, { name: 'Seed' });
		await applyPickedTags(t.db, home, seed, [{ id: null, name: 'Pasta', category_id: null }]);
		const pasta = (await getMealTags(t.db, home, seed))[0];
		await updateTag(t.db, home, pasta.id, { name: 'Teigwaren', category_id: null });
		await updateTag(t.db, home, pasta.id, { name: 'Nudelgerichte', category_id: null });
		// "Nudeln" is not an alias, "Teigwaren" is.
		const file = agentFile([
			{ name: 'Spaghetti', tags: ['Teigwaren', { name: 'Schnell', category: 'Aufwand' }] }
		]);
		const report = await runImport(t.db, home, file, { dryRun: false });
		expect(report.result).toEqual({ created: 1, updated: 0, skipped: 0 });
		const spaghetti = (await mealsOf(home)).find((m) => m.name === 'Spaghetti')!;
		expect(await tagNames(home, spaghetti.id)).toEqual(['Nudelgerichte', 'Schnell']);
		const [schnell] = await t.db.select().from(tag).where(eq(tag.name, 'Schnell'));
		const [category] = await t.db
			.select()
			.from(tagCategory)
			.where(eq(tagCategory.id, schnell.category_id!));
		expect(category).toMatchObject({ name: 'Aufwand', household_id: home });
	});

	describe('merge modes', () => {
		let id: string;
		const incoming = agentFile([
			{
				name: 'Lasagne',
				notes: 'Neue Notiz',
				book_title: 'Neues Buch',
				book_page: '6',
				urls: ['https://example.com/a', 'https://example.com/new'],
				tags: ['Neu']
			}
		]);

		beforeEach(async () => {
			id = await addMeal(home, {
				name: 'Lasagne',
				notes: 'Alte Notiz',
				urls: ['https://example.com/a'],
				effort: 2
			});
			await applyPickedTags(t.db, home, id, [{ id: null, name: 'Alt', category_id: null }]);
		});

		it('skip (the default) leaves the existing meal alone', async () => {
			const report = await runImport(t.db, home, incoming, { dryRun: false });
			expect(report.result).toEqual({ created: 0, updated: 0, skipped: 1 });
			expect(await getMeal(t.db, home, id)).toMatchObject({
				notes: notesFromMarkdown('Alte Notiz'),
				book: null,
				book_page: null
			});
			expect(await tagNames(home, id)).toEqual(['Alt']);
		});

		it('merge fills blanks, unions tags and URLs, never overwrites non-empty fields', async () => {
			const report = await runImport(t.db, home, incoming, { dryRun: false, mode: 'merge' });
			expect(report.result).toEqual({ created: 0, updated: 1, skipped: 0 });
			expect(await getMeal(t.db, home, id)).toMatchObject({
				notes: notesFromMarkdown('Alte Notiz'),
				book: { title: 'Neues Buch' },
				book_page: '6',
				effort: 2
			});
			expect(await urlsOf(home, id)).toEqual(['https://example.com/a', 'https://example.com/new']);
			expect(await tagNames(home, id)).toEqual(['Alt', 'Neu']);
		});

		it('overwrite replaces fields, URLs and tags with the file', async () => {
			await setLiked(t.db, home, id, true);
			const report = await runImport(t.db, home, incoming, { dryRun: false, mode: 'overwrite' });
			expect(report.result).toEqual({ created: 0, updated: 1, skipped: 0 });
			expect(await getMeal(t.db, home, id)).toMatchObject({
				notes: notesFromMarkdown('Neue Notiz'),
				book: { title: 'Neues Buch' },
				book_page: '6',
				effort: null,
				liked: true
			});
			expect(await urlsOf(home, id)).toEqual(['https://example.com/a', 'https://example.com/new']);
			expect(await tagNames(home, id)).toEqual(['Neu']);
		});
	});

	describe('cookbooks', () => {
		const file = agentFile([
			{ name: 'A', book_title: 'omas  KOCHBUCH', book_page: '1' },
			{ name: 'B', book_title: 'Neues Buch' },
			{ name: 'C', book_title: 'NEUES Buch' }
		]);

		it('are found by folded title or created once, and the dry run says so', async () => {
			const known = await addBook(home, 'Omas Kochbuch', 'Oma');
			await addBook(other, 'Neues Buch', 'Fremd');
			const dry = await runImport(t.db, home, file);
			expect(dry.newBooks).toEqual(['Neues Buch']);
			expect(await booksOf(home)).toEqual([['Omas Kochbuch', 'Oma', 0]]);

			const real = await runImport(t.db, home, file, { dryRun: false });
			expect(real.newBooks).toEqual(['Neues Buch']);
			expect(await booksOf(home)).toEqual([
				['Neues Buch', null, 2],
				['Omas Kochbuch', 'Oma', 1]
			]);
			expect((await mealsOf(home))[0]).toMatchObject({ book_id: known, book_page: '1' });
			expect(await booksOf(other)).toEqual([['Neues Buch', 'Fremd', 0]]);
			const exported = await exportMeals(t.db, home);
			expect(exported.meals[0]).toMatchObject({ book_title: 'Omas Kochbuch', book_page: '1' });
		});

		it('merge keeps the stored book, and the page of another one fills no gap', async () => {
			const stored = await addBook(home, 'Omas Kochbuch');
			for (const name of ['A', 'B']) await addMeal(home, { name, book_id: stored });
			const rows = agentFile([
				{ name: 'A', book_title: 'omas kochbuch', book_page: '1' },
				{ name: 'B', book_title: 'Anderes', book_page: '2' }
			]);
			const report = await runImport(t.db, home, rows, { dryRun: false, mode: 'merge' });
			expect(report.rows.map((r) => r.conflicts)).toEqual([[], ['book_title']]);
			expect(report.newBooks).toEqual([]);
			expect(await mealsOf(home)).toMatchObject([
				{ book_id: stored, book_page: '1' },
				{ book_id: stored, book_page: null }
			]);
		});

		it('skip creates no cookbook for a row that is not written', async () => {
			for (const name of ['A', 'B', 'C']) await addMeal(home, { name });
			const report = await runImport(t.db, home, file, { dryRun: false });
			expect(report.newBooks).toEqual([]);
			expect(await booksOf(home)).toEqual([]);
		});

		it('a title that folds to nothing is an error of its row', async () => {
			const report = await runImport(t.db, home, agentFile([{ name: 'A', book_title: '\u0301' }]));
			expect(report.errors).toMatchObject([{ section: 'meals', index: 0, label: 'A' }]);
		});
	});

	it('reports per-row errors (javascript: URL included) and writes nothing', async () => {
		const report = await runImport(t.db, home, fixture('invalid.json'), { dryRun: false });
		expect(report.ok).toBe(false);
		expect(report.applied).toBe(false);
		expect(report.rows).toEqual([]);
		expect(report.errors.map((e) => e.index)).toEqual([1, 2]);
		expect(report.errors[0]).toMatchObject({ section: 'meals', label: 'Böser Link' });
		expect(report.errors[0].messages).toEqual([de.meals.errors.url]);
		expect(report.errors[1].messages).toEqual(
			expect.arrayContaining([de.meals.errors.nameRequired, de.meals.errors.effort])
		);
		expect(await mealsOf(home)).toEqual([]);
	});

	it('gives unknown fields with wrong types a German message', async () => {
		const report = await runImport(t.db, home, agentFile([{ name: 'X', tags: [42] }]));
		expect(report.errors[0].messages[0]).toMatch(/^„tags\.0“ ist ungültig\.$/);
	});

	it('only reads and writes the given household', async () => {
		// The other household has the same name, import ID, link and tag (as an alias).
		const theirs = await addMeal(other, {
			name: 'Omas Lasagne',
			urls: ['https://example.com/linsen']
		});
		await t.db.update(meal).set({ external_id: 'agent-1' }).where(eq(meal.id, theirs));
		const foreign = (await createTag(t.db, other, 'Fremd'))!;
		expect(await addTagAlias(t.db, other, foreign.id, 'Suppe')).toBe(true);
		expect(await addTagAlias(t.db, home, foreign.id, 'Anders')).toBe(false);
		const report = await runImport(t.db, home, fixture('meals.json'), {
			dryRun: false,
			mode: 'overwrite'
		});
		expect(report.counts.new).toBe(2);
		expect(report.newTags).toEqual(['Nudeln', 'Italienisch', 'Suppe']);
		expect(await getMeal(t.db, other, theirs)).toMatchObject({ notes: null, book: null });
		expect(await mealsOf(other)).toHaveLength(1);
		expect(await mealsOf(home)).toHaveLength(2);
		expect(await t.db.select().from(tag).where(eq(tag.household_id, other))).toEqual([foreign]);
	});

	it('round-trips through the agent export', async () => {
		await runImport(t.db, home, fixture('meals.json'), { dryRun: false });
		const exported = await exportMeals(t.db, home);
		expect(exported.meals.find((m) => m.name === 'Omas Lasagne')).toMatchObject({
			external_id: 'agent-1',
			tags: [{ name: 'Italienisch', category: 'Küche' }, 'Nudeln']
		});
		const report = await runImport(t.db, other, JSON.stringify(exported), { dryRun: false });
		expect(report.result?.created).toBe(2);
		const urls = await t.db.select().from(mealUrl).where(eq(mealUrl.household_id, other));
		expect(urls.map((u) => u.url).sort()).toEqual([
			'https://example.com/lasagne?utm_source=newsletter',
			'https://example.com/linsen'
		]);
	});
});

describe('which stored meal a row means', () => {
	const run = (file: string, mode: ImportMode = 'skip', dryRun = false) =>
		runImport(t.db, home, file, { mode, dryRun });
	const setId = (id: string, external_id: string) =>
		t.db.update(meal).set({ external_id }).where(eq(meal.id, id));
	const notesByName = async () =>
		Object.fromEntries((await mealsOf(home)).map((m) => [m.name, notesText(m.notes) || null]));

	it.each([
		{ mode: 'skip', updated: 0 },
		{ mode: 'merge', updated: 3 },
		{ mode: 'overwrite', updated: 3 }
	] as const)('$mode: every kind of row is reported and stored by the table', async (c) => {
		const { mode } = c;
		const byName = await addMeal(home, { name: 'Lasagne', notes: 'alt', urls: ['https://a.de/1'] });
		const byId = await addMeal(home, { name: 'Früher', notes: 'alt' });
		await setId(byId, 'x-1');
		const archived = await addMeal(home, { name: 'Suppe' });
		const archivedAt = new Date('2026-12-01T10:00:00Z');
		await archiveMeal(t.db, home, archived, archivedAt);
		const linked = await addMeal(home, { name: 'Ragù', urls: ['https://a.de/link?utm_source=x'] });

		const report = await run(
			agentFile([
				{ name: 'LASAGNE', notes: 'neu', book_page: '4', urls: ['https://a.de/2'], tags: ['T0'] },
				{ name: 'Heute', external_id: 'x-1', book_page: '4', tags: ['T1'] },
				{ name: 'Suppe', book_page: '4', tags: ['T2'] },
				{ name: 'lasagne', notes: 'Wiederholung', tags: ['T3'] },
				{ name: 'Bolognese', notes: 'fremd', urls: ['https://www.a.de/link/'], tags: ['T4'] },
				{ name: 'Neu 1', urls: ['https://a.de/neu'], tags: ['T5'] },
				{ name: 'Neu 2', urls: ['https://a.de/neu'] }
			]),
			mode
		);

		const existing = (id: string, name: string, isArchived = false) => ({
			kind: 'existing',
			id,
			name,
			archived: isArchived
		});
		const skipped = { action: 'skip', conflicts: [] };
		const created = { status: 'new', action: 'create', match: null, conflicts: [] };
		expect(report.rows).toEqual([
			{
				index: 0,
				name: 'LASAGNE',
				status: 'conflict',
				action: mode,
				match: existing(byName, 'Lasagne'),
				conflicts: ['notes']
			},
			{
				index: 1,
				name: 'Heute',
				status: 'conflict',
				action: mode,
				match: existing(byId, 'Früher'),
				conflicts: ['name']
			},
			{
				index: 2,
				name: 'Suppe',
				status: 'duplicate',
				action: mode,
				match: existing(archived, 'Suppe', true),
				conflicts: []
			},
			{
				index: 3,
				name: 'lasagne',
				status: 'duplicate',
				...skipped,
				match: { kind: 'file', index: 0 }
			},
			{
				index: 4,
				name: 'Bolognese',
				status: 'conflict',
				...skipped,
				match: { kind: 'link', id: linked, name: 'Ragù', archived: false }
			},
			{ index: 5, name: 'Neu 1', ...created },
			{ index: 6, name: 'Neu 2', ...created }
		]);
		expect(report.counts).toEqual({ new: 2, duplicate: 2, conflict: 3 });
		expect(report.result).toEqual({ created: 2, updated: c.updated, skipped: 5 - c.updated });
		// Tags come only from rows that are written.
		expect(report.newTags).toEqual(mode === 'skip' ? ['T5'] : ['T1', 'T0', 'T2', 'T5']);

		const book_page = mode === 'skip' ? null : '4';
		expect(await getMeal(t.db, home, byName)).toMatchObject({
			name: mode === 'overwrite' ? 'LASAGNE' : 'Lasagne',
			notes: notesFromMarkdown(mode === 'overwrite' ? 'neu' : 'alt'),
			book_page
		});
		expect(await urlsOf(home, byName)).toEqual(
			{
				skip: ['https://a.de/1'],
				merge: ['https://a.de/1', 'https://a.de/2'],
				overwrite: ['https://a.de/2']
			}[mode]
		);
		expect(await getMeal(t.db, home, byId)).toMatchObject({
			name: mode === 'overwrite' ? 'Heute' : 'Früher',
			notes: mode === 'overwrite' ? null : notesFromMarkdown('alt'),
			external_id: 'x-1',
			book_page
		});
		expect(await getMeal(t.db, home, archived)).toMatchObject({
			book_page,
			archived_at: archivedAt
		});
		expect(await getMeal(t.db, home, linked)).toMatchObject({ name: 'Ragù', notes: null });
		expect(await tagNames(home, linked)).toEqual([]);
		expect(await mealsOf(home)).toHaveLength(6);
	});

	it.each(importModes)('%s: two rows that hit one stored meal lose nothing', async (mode) => {
		await addMeal(home, { name: 'Lasagne', urls: ['https://a.de/pasta'], notes: 'alt' });
		await addMeal(home, { name: 'Auflauf', notes: 'alt' });
		await setId((await mealsOf(home))[0].id, 'x-1');
		const report = await run(
			agentFile([
				{ name: 'Lasagne', notes: 'Lasagne neu' },
				{ name: 'Carbonara', urls: ['https://a.de/pasta'], notes: 'Carbonara neu' },
				// Row 3 means the meal that row 4 claims by its ID.
				{ name: 'Auflauf', notes: 'Auflauf neu' },
				{ name: 'Gratin', external_id: 'x-1', notes: 'Gratin neu' }
			]),
			mode
		);
		expect(report.rows.map((r) => [r.status, r.match?.kind])).toEqual([
			['conflict', 'existing'],
			['conflict', 'link'],
			['duplicate', 'file'],
			['conflict', 'existing']
		]);
		expect(report.rows[2].match).toEqual({ kind: 'file', index: 3 });
		expect(await notesByName()).toEqual(
			mode === 'overwrite'
				? { Lasagne: 'Lasagne neu', Gratin: 'Gratin neu' }
				: { Lasagne: 'alt', Auflauf: 'alt' }
		);
	});

	it('creates the first of two new rows with one name', async () => {
		const file = agentFile([
			{ name: 'Pizza', notes: 'erste' },
			{ name: 'PIZZA', external_id: 'p-2' },
			// The skipped row has not used its ID.
			{ name: 'Calzone', external_id: 'p-2' }
		]);
		const report = await run(file, 'overwrite');
		expect(report.rows.map((r) => [r.status, r.match])).toEqual([
			['new', null],
			['duplicate', { kind: 'file', index: 0 }],
			['new', null]
		]);
		expect(await notesByName()).toEqual({ Pizza: 'erste', Calzone: null });
	});

	it('writes two rows with one name and the IDs of two stored meals', async () => {
		const a = await addMeal(home, { name: 'Pizza' });
		const b = await addMeal(home, { name: 'Pizza' });
		await setId(a, 'a');
		await setId(b, 'b');
		const report = await run(
			agentFile([
				{ name: 'Pizza', external_id: 'a', notes: 'A' },
				{ name: 'Pizza', external_id: 'b', notes: 'B' },
				{ name: 'Pizza', external_id: 'b', notes: 'nochmal' }
			]),
			'overwrite'
		);
		expect(report.rows.map((r) => r.action)).toEqual(['overwrite', 'overwrite', 'skip']);
		expect((await getMeal(t.db, home, a))!.notes).toEqual(notesFromMarkdown('A'));
		expect((await getMeal(t.db, home, b))!.notes).toEqual(notesFromMarkdown('B'));
	});

	it('changes the active one of two meals with the name', async () => {
		const old = await addMeal(home, { name: 'Pizza' });
		await archiveMeal(t.db, home, old, new Date('2026-12-01T10:00:00Z'));
		const active = await addMeal(home, { name: 'Pizza' });
		const report = await run(agentFile([{ name: 'Pizza', notes: 'neu' }]), 'merge');
		expect(report.rows[0].match).toMatchObject({ id: active, archived: false });
		expect((await getMeal(t.db, home, active))!.notes).toEqual(notesFromMarkdown('neu'));
		expect((await getMeal(t.db, home, old))!.notes).toBeNull();
	});

	it('sets an import ID only from the file: merge fills it, overwrite never clears it', async () => {
		const id = await addMeal(home, { name: 'Pizza' });
		await run(agentFile([{ name: 'Pizza', external_id: 'p-1' }]), 'merge');
		expect((await getMeal(t.db, home, id))!.external_id).toBe('p-1');
		await run(agentFile([{ name: 'Pizza', external_id: 'p-2' }]), 'merge');
		expect((await getMeal(t.db, home, id))!.external_id).toBe('p-1');
		await run(agentFile([{ name: 'Pizza' }]), 'overwrite');
		expect((await getMeal(t.db, home, id))!.external_id).toBe('p-1');
	});
});

describe('dry run', () => {
	/** Every row of every table, as text. */
	async function everything() {
		const { rows } = await t.db.$client.query<{ tablename: string }>(
			"select tablename from pg_tables where schemaname = 'public' order by tablename"
		);
		const out: Record<string, unknown> = {};
		for (const { tablename } of rows) {
			const table = await t.db.$client.query(`select x::text from "${tablename}" x order by 1`);
			out[tablename] = table.rows;
		}
		return out;
	}
	/** Runs dry, then for real, and gives both reports without what must differ. */
	async function both(file: string, mode: ImportMode) {
		const before = await everything();
		const dry = await runImport(t.db, home, file, { mode });
		expect(await everything()).toEqual(before);
		const real = await runImport(t.db, home, file, { mode, dryRun: false });
		expect([dry.dryRun, dry.applied]).toEqual([true, false]);
		return { dry: { ...dry, dryRun: false, applied: real.applied }, real, before };
	}

	it.each(importModes)('%s: a meals file reports the same and leaves no trace', async (mode) => {
		await addMeal(home, { name: 'Omas Lasagne', notes: 'alt' });
		const { dry, real, before } = await both(fixture('meals.json'), mode);
		expect(real).toMatchObject({ ok: true, applied: true });
		expect(real.newTags).toContain('Suppe');
		expect(dry).toEqual(real);
		expect(await everything()).not.toEqual(before);
	});

	it.each(importModes)('%s: a backup reports the same and leaves no trace', async (mode) => {
		const { dry, real } = await both(fixture('backup.json'), mode);
		expect(real).toMatchObject({ ok: true, applied: true, newTags: ['Italienisch', 'Suppe'] });
		expect(dry).toEqual(real);
	});

	it('refuses a value the database cannot store, like the import does', async () => {
		// Random, so that Postgres cannot compress it below the size limit of an index row.
		const external_id = Array.from({ length: 300 }, () => crypto.randomUUID()).join('');
		const file = agentFile([
			{ name: 'Gut', tags: ['T'] },
			{ name: 'Zu lang', external_id }
		]);
		const { dry, real, before } = await both(file, 'skip');
		expect(real).toMatchObject({
			ok: false,
			applied: false,
			error: de.data.errors.unstorable,
			rows: []
		});
		expect(dry).toEqual(real);
		expect(await everything()).toEqual(before);
	});

	it('a lost connection is a server error, not a bad file', async () => {
		const own = createDb(t.url, { max: 1 });
		own.$client.on('connect', (client) => client.on('error', () => {}));
		const lost = await t.db.transaction(async (tx) => {
			// Lets the import read, but not write: it waits, and its connection is ended there.
			await tx.execute(sql`lock table meal in exclusive mode`);
			const run = runImport(own, home, agentFile([{ name: 'Suppe' }]), { dryRun: false });
			const outcome = run.then(
				() => 'answered',
				() => 'thrown'
			);
			await vi.waitFor(async () => {
				const { rows } = await t.db.execute(sql`
					select pg_terminate_backend(pid) from pg_stat_activity
					where datname = current_database() and wait_event_type = 'Lock'`);
				expect(rows).toHaveLength(1);
			});
			return outcome;
		});
		expect(lost).toBe('thrown');
		await own.$client.end();
		expect(await mealsOf(home)).toEqual([]);
	});
});

describe('what the app exports', () => {
	it('restores extreme values completely', async () => {
		const long = (start: string) => start.padEnd(1000, 'ä');
		const anna = await addUser(home, 'Anna');
		const old = await addMeal(home, { name: 'Lasagne' });
		await archiveMeal(t.db, home, old, new Date('2026-11-01T10:00:00Z'));
		const second = await addMeal(home, { name: 'Lasagne', urls: ['https://a.de/1'] });
		const third = await addMeal(home, { name: 'lasagne', urls: ['https://a.de/1'] });
		await setLiked(t.db, home, second, true);
		// Stored before there were limits: the data functions do not check them.
		const huge = await createMeal(
			t.db,
			home,
			{
				name: long('Name'),
				notes: notesFromMarkdown(long('Notiz').repeat(50)),
				book_id: await addBook(home, long('Buch'), long('Autor')),
				book_page: long('Seite'),
				// Two spellings of one link stay two links.
				urls: ['https://a.de/x', 'https://www.a.de/x/', `https://a.de/${long('u')}`].concat(
					Array.from({ length: 150 }, (_, i) => `https://a.de/l/${i}`)
				)
			},
			{ external_id: 'huge', created_at: new Date('2020-01-02T03:04:05.678Z') }
		);
		const category = (await createCategory(t.db, home, long('Kategorie')))!;
		await applyPickedTags(t.db, home, huge, [
			{ id: null, name: long('Tag'), category_id: category.id },
			{ id: null, name: long('Bleibt'), category_id: null },
			...Array.from({ length: 120 }, (_, i) => ({ id: null, name: `T${i}`, category_id: null }))
		]);
		// Renamed and merged away: both long names stay as aliases.
		const [tagged] = (await getMealTags(t.db, home, huge)).filter((x) => x.category_id);
		await updateTag(t.db, home, tagged.id, { name: 'Kurz', category_id: category.id });
		const gone = (await createTag(t.db, home, long('Weg')))!;
		await mergeTags(t.db, home, gone.id, tagged.id);
		const day = { date: '2026-12-22', slot: 'dinner' } as const;
		for (const [meal_id, note] of [
			[third, 'zuerst'],
			[second, long('Plan')],
			[third, 'zuletzt']
		])
			await createPlannedItem(t.db, home, { ...day, meal_id, note });
		await createPlannedItem(t.db, home, { date: '2026-12-20', slot: 'lunch', meal_id: huge });
		await archiveMeal(t.db, home, huge, new Date('2026-12-02T10:00:00Z'));
		await requestMeal(t.db, home, second, anna, long('Wunsch'));

		const now = new Date('2026-12-21T09:00:00Z');
		const exported = await exportBackup(t.db, home, now);
		const report = await runImport(t.db, other, JSON.stringify(exported), { dryRun: false });
		expect(report).toMatchObject({ applied: true, error: null, errors: [] });
		expect(exported.meals).toHaveLength(4);
		expect(exported.books).toHaveLength(1);
		expect(exported.tags.find((x) => x.name === 'Kurz')!.aliases).toHaveLength(2);

		/** The ids are new: replace each by what identifies its row. */
		const withoutIds = (file: BackupFile) => {
			const names = new Map<string, string>([
				...file.meals.map((m) => [m.id, `${m.name} ${m.created_at}`] as const),
				...[...file.tags, ...file.categories].map((x) => [x.id, x.name] as const)
			]);
			return JSON.parse(
				JSON.stringify(file, (_, v: unknown) => (typeof v === 'string' ? (names.get(v) ?? v) : v))
			) as BackupFile;
		};
		expect(withoutIds(await exportBackup(t.db, other, now))).toEqual(withoutIds(exported));
	});

	it('gives a reused tag the category of the backup', async () => {
		await createTag(t.db, home, 'italienisch');
		const report = await runImport(t.db, home, fixture('backup.json'), { dryRun: false });
		expect(report.newTags).toEqual(['Suppe']);
		const [reused] = await t.db.select().from(tag).where(eq(tag.normalized, 'italienisch'));
		const [category] = await t.db.select().from(tagCategory);
		expect(reused).toMatchObject({ name: 'italienisch', category_id: category.id });
	});

	it('gives a reused cookbook the author of the backup', async () => {
		await addBook(home, 'omas kochbuch');
		await addBook(home, 'Noch ungenutzt', 'Bleibt');
		const report = await runImport(t.db, home, fixture('backup.json'), { dryRun: false });
		expect(report.newBooks).toEqual([]);
		expect(await booksOf(home)).toEqual([
			['Noch ungenutzt', 'Bleibt', 0],
			['omas kochbuch', 'Oma', 1]
		]);
	});

	it('leaves archived meals out of the meals file', async () => {
		await addMeal(home, { name: 'Aktiv' });
		await archiveMeal(t.db, home, await addMeal(home, { name: 'Alt' }), new Date());
		expect((await exportMeals(t.db, home)).meals.map((m) => m.name)).toEqual(['Aktiv']);
	});

	it('refuses a backup with one import ID, row ID or wish twice', async () => {
		const file = JSON.parse(fixture('backup.json')) as BackupFile;
		for (const m of file.meals) m.external_id = 'x';
		file.tags[1].id = 't1';
		file.meals[1].tag_ids = [];
		file.requests.push(file.requests[0]);
		const report = await runImport(t.db, home, JSON.stringify(file), { dryRun: false });
		expect(report.ok).toBe(false);
		expect(report.errors).toEqual([
			{
				section: 'tags',
				index: 1,
				label: 'Suppe',
				messages: [text('data.errors.duplicateId', { id: 't1' })]
			},
			{
				section: 'meals',
				index: 1,
				label: 'Alte Suppe',
				messages: [text('data.errors.duplicateExternalId', { id: 'x' })]
			},
			{ section: 'requests', index: 1, label: null, messages: [de.data.errors.duplicateRequest] }
		]);
		expect(await mealsOf(home)).toEqual([]);
	});
});

describe('file-level refusals', () => {
	it('refuses files over 5 MB', async () => {
		const padding = 'x'.repeat(MAX_IMPORT_BYTES);
		const report = await runImport(t.db, home, agentFile([{ name: 'Pasta', notes: padding }]), {
			dryRun: false
		});
		expect(report).toMatchObject({ ok: false, error: de.data.errors.tooLarge, applied: false });
		expect(await mealsOf(home)).toEqual([]);
	});

	it('refuses files with more than 2000 meals', async () => {
		const meals = Array.from({ length: MAX_MEALS + 1 }, (_, i) => ({ name: `Gericht ${i}` }));
		const report = await runImport(t.db, home, agentFile(meals), { dryRun: false });
		expect(report.ok).toBe(false);
		expect(report.error).toContain(String(MAX_MEALS));
		expect(await mealsOf(home)).toEqual([]);
	});

	it.each(['gestern', 1])('names a bad exported_at (%j) in German', async (exported_at) => {
		const file = { ...(JSON.parse(fixture('backup.json')) as BackupFile), exported_at };
		const report = await runImport(t.db, home, JSON.stringify(file), { dryRun: false });
		expect(report).toMatchObject({
			ok: false,
			applied: false,
			error: text('data.errors.invalidValue', { path: 'exported_at' })
		});
		expect(await mealsOf(home)).toEqual([]);
	});

	it('says that a row is not an object', async () => {
		const report = await runImport(t.db, home, agentFile([{ name: 'Gut' }, 'Pizza', null]));
		expect(report.errors.map((x) => [x.index, x.messages])).toEqual([
			[1, [de.data.errors.invalidRow]],
			[2, [de.data.errors.invalidRow]]
		]);
	});

	it('refuses invalid JSON, foreign formats and unknown versions', async () => {
		expect((await runImport(t.db, home, '{nope')).error).toBe(de.data.errors.invalidJson);
		expect((await runImport(t.db, home, '{"format":"other","version":1,"meals":[]}')).error).toBe(
			de.data.errors.wrongFormat
		);
		expect(
			(await runImport(t.db, home, '{"format":"meal-inspo","version":2,"meals":[]}')).error
		).toBe(de.data.errors.version);
		expect(
			(await runImport(t.db, home, '{"format":"meal-inspo","version":1,"kind":"x","meals":[]}'))
				.error
		).toBe(de.data.errors.kind);
		expect((await runImport(t.db, home, '{"format":"meal-inspo","version":1}')).error).toBe(
			text('data.errors.structure', { field: 'meals' })
		);
		expect((await runImport(t.db, home, '[]')).error).toBe(de.data.errors.wrongFormat);
	});
});

describe('limits', () => {
	const backup = (parts: Record<string, unknown>) =>
		JSON.stringify({ format: 'meal-inspo', version: 1, kind: 'backup', meals: [], ...parts });
	const dryRun = (file: string) => runImport(t.db, home, file);
	const at = '2026-12-01T00:00:00.000Z';

	const many = (n: number) => Array.from({ length: n }, (_, i) => `https://a.de/${i}`);
	it.each([
		['too many tags', agentFile([{ name: 'A', tags: many(101) }]), /Zu viele Tags/],
		['too many URLs', agentFile([{ name: 'A', urls: many(101) }]), /Höchstens 100 Links/],
		['a long tag name', agentFile([{ name: 'A', tags: ['a'.repeat(101)] }]), /höchstens 100/],
		['a NUL in a tag name', agentFile([{ name: 'A', tags: ['a\0'] }]), /ungültig/],
		[
			'a planned date out of range',
			backup({
				meals: [{ id: 'm', name: 'A' }],
				planned_items: [{ date: '3000-01-01', slot: 'lunch', meal_id: 'm' }]
			}),
			/„date“ ist ungültig/
		],
		[
			'a NUL in a note',
			backup({
				meals: [{ id: 'm', name: 'A' }],
				requests: [{ meal_id: 'm', note: 'a\0', requested_at: at }]
			}),
			/„note“ ist ungültig/
		]
	])('a dry run refuses %s with a German message', async (_, file, message) => {
		const report = await dryRun(file);
		expect(report.ok).toBe(false);
		expect(report.errors.flatMap((error) => error.messages).join(' ')).toMatch(message);
	});
});

it('an overwrite import never collides with a meal save or a new category', async () => {
	const id = await addMeal(home, { name: 'Suppe' });
	for (let round = 0; round < 30; round++) {
		const name = `Tag ${round}`;
		const category = `Kategorie ${round}`;
		// The first row creates the tag, the second then needs the meal that the save holds.
		const file = agentFile([
			{ name: `Neu ${round}`, tags: [{ name, category }] },
			{ name: 'Suppe', tags: [name] }
		]);
		const [report] = await Promise.all([
			runImport(t.db, home, file, { mode: 'overwrite', dryRun: false }),
			saveMeal(t.db, home, id, mealSchema.parse({ name: 'Suppe' }), [
				{ id: null, name, category_id: null }
			]),
			createCategory(t.db, home, category)
		]);
		expect(report.applied).toBe(true);
		expect(await tagNames(home, id)).toEqual([name]);
	}
});
