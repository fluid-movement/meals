import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { asc, eq } from 'drizzle-orm';
import { de } from '#lib/i18n/de.ts';
import { MAX_IMPORT_BYTES, MAX_MEALS, type BackupFile } from '#lib/import-export/schema.ts';
import { mealSchema } from '#lib/meal-schema.ts';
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
import { exportBackup, exportMeals } from './export';
import { runImport } from './import';
import { archiveMeal, createMeal, getMeal, toggleLike } from './meals';
import { createPlannedItem } from './plan';
import { requestMeal } from './requests';
import { applyPickedTags, createCategory, getMealTags, renameTag } from './tags';
import { createTestDb, type TestDb } from './test/db';
import { placeholderAddress } from './username';

const fixture = (name: string) =>
	readFileSync(new URL(`../import-export/fixtures/${name}`, import.meta.url), 'utf8');

let t: TestDb;
let home: string;
let other: string;

function addHousehold(name: string): string {
	return t.db.insert(household).values({ name }).returning().all()[0].id;
}

function addUser(householdId: string, name: string): string {
	const id = crypto.randomUUID();
	t.db
		.insert(user)
		.values({ id, name, username: id, email: placeholderAddress(id), household_id: householdId })
		.run();
	return id;
}

const addMeal = (householdId: string, input: Record<string, unknown>) =>
	createMeal(t.db, householdId, mealSchema.parse(input));

const mealsOf = (householdId: string) =>
	t.db
		.select()
		.from(meal)
		.where(eq(meal.household_id, householdId))
		.orderBy(asc(meal.name_normalized))
		.all();

const tagNames = (householdId: string, mealId: string) =>
	getMealTags(t.db, householdId, mealId).map((x) => x.name);

const urlsOf = (householdId: string, mealId: string) =>
	getMeal(t.db, householdId, mealId)!.urls.map((u) => u.url);

const agentFile = (meals: unknown[]) => JSON.stringify({ format: 'meal-inspo', version: 1, meals });

beforeEach(() => {
	t = createTestDb();
	home = addHousehold('home');
	other = addHousehold('other');
});
afterEach(() => t.cleanup());

describe('full backup round trip', () => {
	it('restores everything into an empty household with new ids and no users', () => {
		const anna = addUser(home, 'Anna');
		const lasagne = addMeal(home, {
			name: 'Omas Lasagne',
			urls: ['https://example.com/lasagne', 'https://example.org/l2'],
			book_title: 'Omas Kochbuch',
			effort: 3
		});
		const soup = addMeal(home, { name: 'Alte Suppe', notes: 'Winter' });
		const cuisine = createCategory(t.db, home, 'Küche')!;
		applyPickedTags(t.db, home, lasagne, [
			{ id: null, name: 'Italien', category_id: cuisine.id },
			{ id: null, name: 'Nudeln', category_id: null }
		]);
		applyPickedTags(t.db, home, soup, [{ id: null, name: 'Suppe', category_id: null }]);
		const italien = getMealTags(t.db, home, lasagne).find((x) => x.name === 'Italien')!;
		renameTag(t.db, home, italien.id, 'Italienisch'); // "Italien" becomes an alias
		toggleLike(t.db, home, lasagne);
		expect(
			createPlannedItem(t.db, home, { date: '2026-11-10', slot: 'lunch', meal_id: soup }).ok
		).toBe(true);
		archiveMeal(t.db, home, soup, new Date('2026-12-01T10:00:00Z'));
		requestMeal(t.db, home, lasagne, anna, 'Bald bitte!');
		createPlannedItem(t.db, home, {
			date: '2026-12-22',
			slot: 'dinner',
			meal_id: lasagne,
			note: 'doppelt',
			cook_user_id: anna
		});

		const file = JSON.stringify(exportBackup(t.db, home, new Date('2026-12-21T09:00:00Z')));
		const report = runImport(t.db, other, file, { dryRun: false });
		expect(report).toMatchObject({ ok: true, kind: 'backup', applied: true, error: null });

		const restored = mealsOf(other);
		expect(restored.map((m) => m.name)).toEqual(['Alte Suppe', 'Omas Lasagne']);
		const [newSoup, newLasagne] = restored;
		expect([newSoup.id, newLasagne.id]).not.toContain(lasagne);
		expect([newSoup.id, newLasagne.id]).not.toContain(soup);
		expect(newLasagne).toMatchObject({
			liked: true,
			archived_at: null,
			book_title: 'Omas Kochbuch',
			effort: 3
		});
		expect(newSoup.archived_at).toEqual(new Date('2026-12-01T10:00:00Z'));
		expect(newSoup.created_at).toEqual(mealsOf(home)[0].created_at);
		expect(urlsOf(other, newLasagne.id)).toEqual([
			'https://example.com/lasagne',
			'https://example.org/l2'
		]);
		expect(tagNames(other, newLasagne.id)).toEqual(['Italienisch', 'Nudeln']);
		expect(tagNames(other, newSoup.id)).toEqual(['Suppe']);

		const restoredTag = t.db.select().from(tag).where(eq(tag.household_id, other)).all();
		const category = t.db
			.select()
			.from(tagCategory)
			.where(eq(tagCategory.household_id, other))
			.get()!;
		expect(category.name).toBe('Küche');
		expect(category.id).not.toBe(cuisine.id);
		expect(restoredTag.find((x) => x.name === 'Italienisch')!.category_id).toBe(category.id);
		const aliases = t.db.select().from(tagAlias).where(eq(tagAlias.household_id, other)).all();
		expect(aliases.map((a) => a.name)).toEqual(['Italien']);
		expect(aliases[0].tag_id).toBe(restoredTag.find((x) => x.name === 'Italienisch')!.id);

		const requests = t.db
			.select()
			.from(requestedMeal)
			.where(eq(requestedMeal.household_id, other))
			.all();
		expect(requests).toEqual([
			expect.objectContaining({ meal_id: newLasagne.id, note: 'Bald bitte!', requested_by: null })
		]);
		const items = t.db
			.select()
			.from(plannedItem)
			.where(eq(plannedItem.household_id, other))
			.orderBy(asc(plannedItem.date))
			.all();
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
		expect(mealsOf(home)).toHaveLength(2);
	});

	it('restores the backup fixture with remapped references', () => {
		const report = runImport(t.db, home, fixture('backup.json'), { dryRun: false });
		expect(report.ok).toBe(true);
		expect(report.backup).toEqual({
			categories: 1,
			tags: 2,
			aliases: 1,
			requests: 1,
			planned_items: 2
		});
		const ids = mealsOf(home).map((m) => m.id);
		expect(ids).not.toContain('m1');
		const items = t.db.select().from(plannedItem).where(eq(plannedItem.household_id, home)).all();
		expect(items.every((i) => ids.includes(i.meal_id))).toBe(true);
	});

	it('refuses a backup into a household that already has meals and writes nothing', () => {
		addMeal(home, { name: 'Schon da' });
		for (const dryRun of [true, false]) {
			const report = runImport(t.db, home, fixture('backup.json'), { dryRun });
			expect(report).toMatchObject({ ok: false, applied: false, error: de.data.errors.notEmpty });
		}
		expect(mealsOf(home).map((m) => m.name)).toEqual(['Schon da']);
		expect(t.db.select().from(tag).all()).toEqual([]);
		expect(t.db.select().from(plannedItem).all()).toEqual([]);
	});

	it('reports broken references per row and writes nothing', () => {
		const file = JSON.parse(fixture('backup.json')) as BackupFile;
		file.planned_items[0].meal_id = 'missing';
		file.meals[1].tag_ids = ['nope'];
		const report = runImport(t.db, home, JSON.stringify(file), { dryRun: false });
		expect(report.ok).toBe(false);
		expect(report.errors.map((e) => [e.section, e.index])).toEqual([
			['meals', 1],
			['planned_items', 0]
		]);
		expect(mealsOf(home)).toEqual([]);
	});
});

describe('agent import', () => {
	it('dry run lists new, duplicate and conflict rows without writing', () => {
		const lasagne = addMeal(home, { name: 'omas lasagne', notes: 'Andere Notiz' });
		addMeal(home, { name: 'Gulasch', urls: ['https://www.example.com/linsen/'] });
		const report = runImport(t.db, home, fixture('meals.json'));
		expect(report).toMatchObject({ ok: true, kind: 'meals', dryRun: true, applied: false });
		expect(report.rows.map((r) => [r.name, r.status, r.action])).toEqual([
			['Omas Lasagne', 'conflict', 'skip'],
			['Linsensuppe', 'conflict', 'skip']
		]);
		expect(report.rows[0].match).toEqual({ kind: 'existing', id: lasagne, name: 'omas lasagne' });
		expect(report.rows[0].conflicts).toEqual(['notes']);
		expect(report.rows[1].conflicts).toEqual(['name']); // matched by URL, named differently

		const fresh = runImport(t.db, other, fixture('meals.json'));
		expect(fresh.counts).toEqual({ new: 2, duplicate: 0, conflict: 0, error: 0 });
		expect(fresh.newTags).toEqual(['Nudeln', 'Italienisch', 'Suppe']);
		expect(mealsOf(home)).toHaveLength(2);
		expect(mealsOf(other)).toEqual([]);
		expect(t.db.select().from(tag).all()).toEqual([]);
	});

	it('creates meals with URLs, tags and categories, resolving tags through aliases', () => {
		const seed = addMeal(home, { name: 'Seed' });
		applyPickedTags(t.db, home, seed, [{ id: null, name: 'Pasta', category_id: null }]);
		const pasta = getMealTags(t.db, home, seed)[0];
		renameTag(t.db, home, pasta.id, 'Teigwaren');
		renameTag(t.db, home, pasta.id, 'Nudelgerichte');
		// "Nudeln" is not an alias, "Teigwaren" is.
		const file = agentFile([
			{ name: 'Spaghetti', tags: ['Teigwaren', { name: 'Schnell', category: 'Aufwand' }] }
		]);
		const report = runImport(t.db, home, file, { dryRun: false });
		expect(report.result).toEqual({ created: 1, updated: 0, skipped: 0 });
		const spaghetti = mealsOf(home).find((m) => m.name === 'Spaghetti')!;
		expect(tagNames(home, spaghetti.id)).toEqual(['Nudelgerichte', 'Schnell']);
		const schnell = t.db.select().from(tag).where(eq(tag.name, 'Schnell')).get()!;
		const category = t.db
			.select()
			.from(tagCategory)
			.where(eq(tagCategory.id, schnell.category_id!))
			.get();
		expect(category).toMatchObject({ name: 'Aufwand', household_id: home });
	});

	it('dedupes by external id first, then normalized name, then normalized URL', () => {
		const byExternal = addMeal(home, { name: 'Irgendwas' });
		t.db.update(meal).set({ external_id: 'x-1' }).where(eq(meal.id, byExternal)).run();
		const byName = addMeal(home, { name: 'Crème Brûlée' });
		const byUrl = addMeal(home, {
			name: 'Ohne Namen',
			urls: ['https://example.com/a?utm_source=x']
		});
		const report = runImport(
			t.db,
			home,
			agentFile([
				{ name: 'Ganz neu', external_id: 'x-1' },
				{ name: 'creme brulee ' },
				{ name: 'Anders', urls: ['https://WWW.example.com/a/'] },
				{ name: 'Wirklich neu', urls: ['https://example.com/b'] }
			])
		);
		expect(report.rows.map((r) => (r.match?.kind === 'existing' ? r.match.id : null))).toEqual([
			byExternal,
			byName,
			byUrl,
			null
		]);
	});

	it('skips rows that repeat an earlier row of the same file', () => {
		const report = runImport(
			t.db,
			home,
			agentFile([{ name: 'Pizza' }, { name: 'PIZZA', notes: 'x' }]),
			{ dryRun: false, mode: 'overwrite' }
		);
		expect(report.rows[1]).toMatchObject({
			status: 'duplicate',
			action: 'skip',
			match: { kind: 'file', index: 0 }
		});
		expect(report.result).toEqual({ created: 1, updated: 0, skipped: 1 });
		expect(mealsOf(home).map((m) => m.notes)).toEqual([null]);
	});

	describe('merge modes', () => {
		let id: string;
		const incoming = agentFile([
			{
				name: 'Lasagne',
				notes: 'Neue Notiz',
				book_title: 'Neues Buch',
				servings: 6,
				urls: ['https://example.com/a', 'https://example.com/new'],
				tags: ['Neu']
			}
		]);

		beforeEach(() => {
			id = addMeal(home, {
				name: 'Lasagne',
				notes: 'Alte Notiz',
				urls: ['https://example.com/a'],
				effort: 2
			});
			applyPickedTags(t.db, home, id, [{ id: null, name: 'Alt', category_id: null }]);
		});

		it('skip (the default) leaves the existing meal alone', () => {
			const report = runImport(t.db, home, incoming, { dryRun: false });
			expect(report.result).toEqual({ created: 0, updated: 0, skipped: 1 });
			expect(getMeal(t.db, home, id)).toMatchObject({
				notes: 'Alte Notiz',
				book_title: null,
				servings: null
			});
			expect(tagNames(home, id)).toEqual(['Alt']);
		});

		it('merge fills blanks, unions tags and URLs, never overwrites non-empty fields', () => {
			const report = runImport(t.db, home, incoming, { dryRun: false, mode: 'merge' });
			expect(report.result).toEqual({ created: 0, updated: 1, skipped: 0 });
			expect(getMeal(t.db, home, id)).toMatchObject({
				notes: 'Alte Notiz',
				book_title: 'Neues Buch',
				servings: 6,
				effort: 2
			});
			expect(urlsOf(home, id)).toEqual(['https://example.com/a', 'https://example.com/new']);
			expect(tagNames(home, id)).toEqual(['Alt', 'Neu']);
		});

		it('overwrite replaces fields, URLs and tags with the file', () => {
			toggleLike(t.db, home, id);
			const report = runImport(t.db, home, incoming, { dryRun: false, mode: 'overwrite' });
			expect(report.result).toEqual({ created: 0, updated: 1, skipped: 0 });
			expect(getMeal(t.db, home, id)).toMatchObject({
				notes: 'Neue Notiz',
				book_title: 'Neues Buch',
				servings: 6,
				effort: null,
				liked: true
			});
			expect(urlsOf(home, id)).toEqual(['https://example.com/a', 'https://example.com/new']);
			expect(tagNames(home, id)).toEqual(['Neu']);
		});
	});

	it('reports per-row errors (javascript: URL included) and writes nothing', () => {
		const report = runImport(t.db, home, fixture('invalid.json'), { dryRun: false });
		expect(report.ok).toBe(false);
		expect(report.applied).toBe(false);
		expect(report.rows.map((r) => r.status)).toEqual(['new', 'error', 'error']);
		expect(report.errors.map((e) => e.index)).toEqual([1, 2]);
		expect(report.errors[0]).toMatchObject({ section: 'meals', label: 'Böser Link' });
		expect(report.errors[0].messages).toEqual([de.meals.errors.url]);
		expect(report.errors[1].messages).toEqual(
			expect.arrayContaining([de.meals.errors.nameRequired, de.meals.errors.effort])
		);
		expect(mealsOf(home)).toEqual([]);
	});

	it('gives unknown fields with wrong types a German message', () => {
		const report = runImport(t.db, home, agentFile([{ name: 'X', tags: [42] }]));
		expect(report.errors[0].messages[0]).toMatch(/^„tags\.0“ ist ungültig\.$/);
	});

	it('only reads and writes the given household', () => {
		addMeal(other, { name: 'Omas Lasagne' });
		const report = runImport(t.db, home, fixture('meals.json'), { dryRun: false });
		expect(report.counts.new).toBe(2);
		expect(mealsOf(other)).toHaveLength(1);
		expect(mealsOf(home)).toHaveLength(2);
		expect(t.db.select().from(tag).where(eq(tag.household_id, other)).all()).toEqual([]);
	});

	it('round-trips through the agent export', () => {
		runImport(t.db, home, fixture('meals.json'), { dryRun: false });
		const exported = exportMeals(t.db, home);
		expect(exported.meals.find((m) => m.name === 'Omas Lasagne')).toMatchObject({
			external_id: 'agent-1',
			tags: [{ name: 'Italienisch', category: 'Küche' }, 'Nudeln']
		});
		const report = runImport(t.db, other, JSON.stringify(exported), { dryRun: false });
		expect(report.result?.created).toBe(2);
		const urls = t.db.select().from(mealUrl).where(eq(mealUrl.household_id, other)).all();
		expect(urls.map((u) => u.url).sort()).toEqual([
			'https://example.com/lasagne?utm_source=newsletter',
			'https://example.com/linsen'
		]);
	});
});

describe('file-level refusals', () => {
	it('refuses files over 5 MB', () => {
		const padding = 'x'.repeat(MAX_IMPORT_BYTES);
		const report = runImport(t.db, home, agentFile([{ name: 'Pasta', notes: padding }]), {
			dryRun: false
		});
		expect(report).toMatchObject({ ok: false, error: de.data.errors.tooLarge, applied: false });
		expect(mealsOf(home)).toEqual([]);
	});

	it('refuses files with more than 2000 meals', () => {
		const meals = Array.from({ length: MAX_MEALS + 1 }, (_, i) => ({ name: `Gericht ${i}` }));
		const report = runImport(t.db, home, agentFile(meals), { dryRun: false });
		expect(report.ok).toBe(false);
		expect(report.error).toContain(String(MAX_MEALS));
		expect(mealsOf(home)).toEqual([]);
	});

	it('refuses files with more than 20000 planned items', () => {
		const file = JSON.parse(fixture('backup.json')) as BackupFile;
		file.planned_items = Array.from({ length: 20001 }, () => file.planned_items[0]);
		const report = runImport(t.db, home, JSON.stringify(file), { dryRun: false });
		expect(report.ok).toBe(false);
		expect(report.error).toContain('20000');
		expect(mealsOf(home)).toEqual([]);
	});

	it('refuses invalid JSON, foreign formats and unknown versions', () => {
		expect(runImport(t.db, home, '{nope').error).toBe(de.data.errors.invalidJson);
		expect(runImport(t.db, home, '{"format":"other","version":1,"meals":[]}').error).toBe(
			de.data.errors.wrongFormat
		);
		expect(runImport(t.db, home, '{"format":"meal-inspo","version":2,"meals":[]}').error).toBe(
			de.data.errors.version
		);
	});
});
