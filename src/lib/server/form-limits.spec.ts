// Limits for typed text, tried through the form actions: every way in refuses, and undo does not.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { de, t } from '#lib/i18n/de.ts';
import {
	BOOK_AUTHOR_MAX,
	MEAL_LIMITS,
	mealSchema,
	TAG_NAME_MAX,
	WISH_NOTE_MAX
} from '#lib/meal-schema.ts';
import { actions as editMeal } from '../../routes/meals/[id]/edit/+page.server';
import { actions as newMeal } from '../../routes/meals/new/+page.server';
import { actions as sourceActions } from '../../routes/sources/+page.server';
import { actions as tagActions } from '../../routes/tags/+page.server';
import { createBook } from './books';
import {
	book,
	household,
	meal,
	plannedItem,
	requestedMeal,
	tag,
	tagCategory,
	user
} from './db/schema';
import { createMeal } from './meals';
import { planActions } from './plan-actions';
import { createPlannedItem } from './plan';
import { requestAction, restoreRequestAction } from './requests-actions';
import { createCategory, createTag } from './tags';
import { useTestDb } from './test/db';
import { placeholderAddress } from './username';

const test = useTestDb();
// The actions take the app's pool: give them the test database.
vi.mock('./app', () => ({ getDb: () => test.db }));

let home: string;
let anna: string;

beforeEach(async () => {
	const [row] = await test.db.insert(household).values({ name: 'home' }).returning();
	home = row.id;
	anna = crypto.randomUUID();
	await test.db.insert(user).values({
		id: anna,
		name: 'Anna',
		username: anna,
		email: placeholderAddress(anna),
		household_id: home
	});
});

type Fields = Record<string, string>;

function event(fields: Fields, params: Fields = {}) {
	const body = new FormData();
	for (const [key, value] of Object.entries(fields)) body.append(key, value);
	return {
		locals: { user: { id: anna, household_id: home } },
		params,
		request: new Request('http://localhost/', { method: 'POST', body })
	} as never;
}

/** A successful meal form answers with a thrown redirect. */
async function submitted(answer: unknown) {
	await expect(Promise.resolve(answer)).rejects.toMatchObject({ status: 303 });
}

const addMeal = (name: string) => createMeal(test.db, home, mealSchema.parse({ name }));
const planned = async (note: string | null = null) => {
	const result = await createPlannedItem(test.db, home, {
		meal_id: await addMeal('Pasta'),
		date: '2026-12-21',
		slot: 'dinner',
		note
	});
	if (!result.ok) throw new Error(result.reason);
	return result.id;
};
const newTag = (name: string) => ({ tag: JSON.stringify({ id: null, name, category_id: null }) });

describe('names of tags and categories', () => {
	const long = 'x'.repeat(TAG_NAME_MAX + 1);
	const sentence = t('data.errors.nameTooLong', { max: TAG_NAME_MAX });
	const refused = { status: 400, data: { errors: { name: sentence } } };

	it('refuses a long name when a tag is renamed', async () => {
		const created = await createTag(test.db, home, 'Nudeln');
		const answer = await tagActions.renameTag(event({ id: created!.id, name: long }));
		expect(answer).toMatchObject(refused);
		expect((await test.db.select().from(tag))[0].name).toBe('Nudeln');
	});

	it('refuses a long name for a new and a renamed category', async () => {
		expect(await tagActions.createCategory(event({ name: long }))).toMatchObject(refused);
		expect(await test.db.select().from(tagCategory)).toEqual([]);

		const category = await createCategory(test.db, home, 'Küche');
		const answer = await tagActions.renameCategory(event({ id: category!.id, name: long }));
		expect(answer).toMatchObject(refused);
		expect((await test.db.select().from(tagCategory))[0].name).toBe('Küche');
	});

	it('refuses a long new tag in both meal forms and stores nothing', async () => {
		const fields = { name: 'Suppe', ...newTag(long) };
		const tagsRefused = { status: 400, data: { errors: { tags: sentence } } };
		expect(await newMeal.default(event(fields))).toMatchObject(tagsRefused);
		expect(await test.db.select().from(meal)).toEqual([]);

		const id = await addMeal('Pasta');
		expect(await editMeal.default(event(fields, { id }))).toMatchObject(tagsRefused);
		expect((await test.db.select().from(meal))[0].name).toBe('Pasta');
		expect(await test.db.select().from(tag)).toEqual([]);
	});

	it('accepts a name of exactly the limit', async () => {
		const name = 'x'.repeat(TAG_NAME_MAX);
		expect(await tagActions.createCategory(event({ name: ` ${name} ` }))).toEqual({ ok: true });
	});
});

describe('cookbooks', () => {
	it('refuses a long title and author, a taken title and a blank one, each in its field', async () => {
		const longTitle = 'x'.repeat(MEAL_LIMITS.bookTitle + 1);
		const longAuthor = 'x'.repeat(BOOK_AUTHOR_MAX + 1);
		expect(
			await sourceActions.createBook(event({ title: longTitle, author: longAuthor }))
		).toMatchObject({
			status: 400,
			data: {
				errors: {
					title: t('meals.errors.tooLong', {
						field: de.sources.bookTitle,
						max: MEAL_LIMITS.bookTitle
					}),
					author: t('meals.errors.tooLong', { field: de.sources.bookAuthor, max: BOOK_AUTHOR_MAX })
				}
			}
		});
		const e = de.sources.errors;
		expect(await sourceActions.createBook(event({ title: ' ' }))).toMatchObject({
			data: { errors: { title: e.blank } }
		});
		expect(await sourceActions.createBook(event({ title: 'Ofen' }))).toEqual({ ok: true });
		expect(await sourceActions.createBook(event({ title: 'OFEN' }))).toMatchObject({
			data: { errors: { title: e.conflict } }
		});
		expect(await test.db.select().from(book)).toHaveLength(1);
	});

	it('names a book that is gone in both meal forms and keeps the input', async () => {
		const [theirs] = await test.db.insert(household).values({ name: 'other' }).returning();
		const foreign = await createBook(test.db, theirs.id, { title: 'Fremd', author: null });
		if (!foreign.ok) throw new Error(foreign.reason);
		const fields = { name: 'Suppe', book_id: foreign.book.id, book_page: '3' };
		const refused = {
			status: 400,
			data: { values: fields, errors: { book_id: de.meals.errors.bookGone } }
		};
		expect(await newMeal.default(event(fields))).toMatchObject(refused);
		const id = await addMeal('Pasta');
		expect(await editMeal.default(event(fields, { id }))).toMatchObject(refused);
		expect((await test.db.select().from(meal)).map((row) => row.name)).toEqual(['Pasta']);
	});
});

describe('notes and quick-create', () => {
	it('refuses a long wish note instead of cutting it', async () => {
		const id = await addMeal('Pasta');
		const long = 'x'.repeat(WISH_NOTE_MAX + 1);
		expect(await requestAction(event({ id, note: long }))).toMatchObject({
			status: 400,
			data: { error: t('errors.noteTooLong', { max: WISH_NOTE_MAX }) }
		});
		expect(await test.db.select().from(requestedMeal)).toEqual([]);
	});

	it('brings back a wish with an over-long stored note in full', async () => {
		const long = 'x'.repeat(WISH_NOTE_MAX + 1);
		await restoreRequestAction(
			event({
				meal_id: await addMeal('Pasta'),
				requested_at: '2026-12-21T10:00:00.000Z',
				note: long
			})
		);
		expect((await test.db.select().from(requestedMeal))[0].note).toBe(long);
	});

	it('refuses a long note of a planned item and keeps the old one', async () => {
		const id = await planned('alt');
		const long = 'x'.repeat(MEAL_LIMITS.notes + 1);
		expect(await planActions.update(event({ id, note: long }))).toMatchObject({
			status: 400,
			data: { error: t('errors.noteTooLong', { max: MEAL_LIMITS.notes }) }
		});
		expect((await test.db.select().from(plannedItem))[0].note).toBe('alt');
	});

	it('refuses a long name in quick-create', async () => {
		const name = 'x'.repeat(MEAL_LIMITS.name + 1);
		const answer = await planActions.quickCreate(
			event({ name, date: '2026-12-21', slot: 'dinner' })
		);
		expect(answer).toMatchObject({
			status: 400,
			data: {
				error: t('meals.errors.tooLong', { field: de.meals.fields.name, max: MEAL_LIMITS.name })
			}
		});
		expect(await test.db.select().from(meal)).toEqual([]);
	});

	it('restores a planned item whose stored note is over the limit', async () => {
		const long = 'x'.repeat(MEAL_LIMITS.notes + 1);
		const id = await planned(long);
		const answer = (await planActions.remove(event({ id }))) as {
			removed: Record<string, string | number | null>;
		};
		// As the item form posts it back.
		const fields = Object.fromEntries(
			Object.entries(answer.removed).map(([key, value]) => [key, String(value ?? '')])
		);
		expect(await planActions.restore(event(fields))).toMatchObject({ id });
		expect((await test.db.select().from(plannedItem))[0].note).toBe(long);
	});
});

describe('NUL characters', () => {
	it('are left out of plan notes, wish notes and tag names', async () => {
		const id = await planned();
		await planActions.update(event({ id, note: 'a\0b' }));
		expect((await test.db.select().from(plannedItem))[0].note).toBe('ab');

		await requestAction(event({ id: await addMeal('Suppe'), note: 'c\0d' }));
		expect((await test.db.select().from(requestedMeal))[0].note).toBe('cd');

		const created = await createTag(test.db, home, 'Alt');
		await tagActions.renameTag(event({ id: created!.id, name: 'Ne\0u', category_id: 'none' }));
		await submitted(newMeal.default(event({ name: 'Reis', ...newTag('Ta\0g') })));
		const names = (await test.db.select().from(tag)).map((row) => row.name).sort();
		expect(names).toEqual(['Neu', 'Tag']);
	});

	it('are left out of meal names, from the form and from quick-create', async () => {
		await submitted(newMeal.default(event({ name: 'Ri\0sotto' })));
		await planActions.quickCreate(event({ name: 'Cur\0ry', date: '2026-12-21', slot: 'dinner' }));
		const names = (await test.db.select().from(meal)).map((row) => row.name).sort();
		expect(names).toEqual(['Curry', 'Risotto']);
	});
});
