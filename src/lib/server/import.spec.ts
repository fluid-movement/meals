import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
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
import { archiveMeal, createMeal, getMeal, setLiked } from './meals';
import { saveMeal } from './meal-save';
import { createPlannedItem } from './plan';
import { requestMeal } from './requests';
import { applyPickedTags, createCategory, getMealTags, updateTag } from './tags';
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
	createMeal(t.db, householdId, mealSchema.parse(input));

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
			book_title: 'Omas Kochbuch',
			effort: 3
		});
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
			book_title: 'Omas Kochbuch',
			effort: 3
		});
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

describe('agent import', () => {
	it('dry run lists new, duplicate and conflict rows without writing', async () => {
		const lasagne = await addMeal(home, { name: 'omas lasagne', notes: 'Andere Notiz' });
		await addMeal(home, { name: 'Gulasch', urls: ['https://www.example.com/linsen/'] });
		const report = await runImport(t.db, home, fixture('meals.json'));
		expect(report).toMatchObject({ ok: true, kind: 'meals', dryRun: true, applied: false });
		expect(report.rows.map((r) => [r.name, r.status, r.action])).toEqual([
			['Omas Lasagne', 'conflict', 'skip'],
			['Linsensuppe', 'conflict', 'skip']
		]);
		expect(report.rows[0].match).toEqual({ kind: 'existing', id: lasagne, name: 'omas lasagne' });
		expect(report.rows[0].conflicts).toEqual(['notes']);
		expect(report.rows[1].conflicts).toEqual(['name']); // matched by URL, named differently

		const fresh = await runImport(t.db, other, fixture('meals.json'));
		expect(fresh.counts).toEqual({ new: 2, duplicate: 0, conflict: 0, error: 0 });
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

	it('dedupes by external id first, then normalized name, then normalized URL', async () => {
		const byExternal = await addMeal(home, { name: 'Irgendwas' });
		await t.db.update(meal).set({ external_id: 'x-1' }).where(eq(meal.id, byExternal));
		const byName = await addMeal(home, { name: 'Crème Brûlée' });
		const byUrl = await addMeal(home, {
			name: 'Ohne Namen',
			urls: ['https://example.com/a?utm_source=x']
		});
		const report = await runImport(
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

	it('skips rows that repeat an earlier row of the same file', async () => {
		const report = await runImport(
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
		expect((await mealsOf(home)).map((m) => m.notes)).toEqual([null]);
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
				notes: 'Alte Notiz',
				book_title: null,
				servings: null
			});
			expect(await tagNames(home, id)).toEqual(['Alt']);
		});

		it('merge fills blanks, unions tags and URLs, never overwrites non-empty fields', async () => {
			const report = await runImport(t.db, home, incoming, { dryRun: false, mode: 'merge' });
			expect(report.result).toEqual({ created: 0, updated: 1, skipped: 0 });
			expect(await getMeal(t.db, home, id)).toMatchObject({
				notes: 'Alte Notiz',
				book_title: 'Neues Buch',
				servings: 6,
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
				notes: 'Neue Notiz',
				book_title: 'Neues Buch',
				servings: 6,
				effort: null,
				liked: true
			});
			expect(await urlsOf(home, id)).toEqual(['https://example.com/a', 'https://example.com/new']);
			expect(await tagNames(home, id)).toEqual(['Neu']);
		});
	});

	it('reports per-row errors (javascript: URL included) and writes nothing', async () => {
		const report = await runImport(t.db, home, fixture('invalid.json'), { dryRun: false });
		expect(report.ok).toBe(false);
		expect(report.applied).toBe(false);
		expect(report.rows.map((r) => r.status)).toEqual(['new', 'error', 'error']);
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
		await addMeal(other, { name: 'Omas Lasagne' });
		const report = await runImport(t.db, home, fixture('meals.json'), { dryRun: false });
		expect(report.counts.new).toBe(2);
		expect(await mealsOf(other)).toHaveLength(1);
		expect(await mealsOf(home)).toHaveLength(2);
		expect(await t.db.select().from(tag).where(eq(tag.household_id, other))).toEqual([]);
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

	it('refuses files with more than 20000 planned items', async () => {
		const file = JSON.parse(fixture('backup.json')) as BackupFile;
		file.planned_items = Array.from({ length: 20001 }, () => file.planned_items[0]);
		const report = await runImport(t.db, home, JSON.stringify(file), { dryRun: false });
		expect(report.ok).toBe(false);
		expect(report.error).toContain('20000');
		expect(await mealsOf(home)).toEqual([]);
	});

	it('refuses invalid JSON, foreign formats and unknown versions', async () => {
		expect((await runImport(t.db, home, '{nope')).error).toBe(de.data.errors.invalidJson);
		expect((await runImport(t.db, home, '{"format":"other","version":1,"meals":[]}')).error).toBe(
			de.data.errors.wrongFormat
		);
		expect(
			(await runImport(t.db, home, '{"format":"meal-inspo","version":2,"meals":[]}')).error
		).toBe(de.data.errors.version);
	});
});

describe('limits', () => {
	const many = <T>(n: number, make: (i: number) => T) =>
		Array.from({ length: n }, (_, i) => make(i));
	const backup = (parts: Record<string, unknown>) =>
		JSON.stringify({ format: 'meal-inspo', version: 1, kind: 'backup', meals: [], ...parts });
	const dryRun = (file: string) => runImport(t.db, home, file);
	const at = '2026-12-01T00:00:00.000Z';

	it.each([
		['tags per meal', agentFile([{ name: 'A', tags: many(101, (i) => `t${i}`) }]), /zu viele Tags/],
		[
			'URLs per meal',
			agentFile([{ name: 'A', urls: many(101, (i) => `https://a.de/${i}`) }]),
			/zu viele Links/
		],
		[
			'distinct tag names per file',
			agentFile(many(21, (m) => ({ name: `M${m}`, tags: many(100, (i) => `t${m}-${i}`) }))),
			/Zu viele Tags/
		],
		[
			'tags per backup meal',
			backup({ meals: [{ id: 'm', name: 'A', tag_ids: many(101, String) }] }),
			/zu viele Tags/
		],
		['backup tags', backup({ tags: many(2001, (i) => ({ id: `${i}`, name: 't' })) }), /viele Tags/],
		[
			'backup categories',
			backup({ categories: many(501, (i) => ({ id: `${i}`, name: 'c' })) }),
			/viele Kategorien/
		],
		[
			'aliases per tag',
			backup({ tags: [{ id: 't', name: 'x', aliases: many(101, String) }] }),
			/zu viele Aliase/
		],
		[
			'requests',
			backup({ requests: many(2001, () => ({ meal_id: 'm', requested_at: at })) }),
			/viele Wünsche/
		]
	])('a dry run refuses too many %s', async (_, file, message) => {
		const report = await dryRun(file);
		expect(report).toMatchObject({ ok: false, rows: [] });
		expect(report.error).toMatch(message);
	});

	it('accepts the limits themselves', async () => {
		const meals = many(20, (m) => ({ name: `M${m}`, tags: many(100, (i) => `t${m}-${i}`) }));
		expect((await dryRun(agentFile(meals))).ok).toBe(true);
	});

	it.each([
		['servings', agentFile([{ name: 'A', servings: 1001 }]), /Portionen: höchstens 1000/],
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
