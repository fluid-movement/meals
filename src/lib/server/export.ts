// Export of a household as a meal-inspo JSON file (see #lib/import-export/schema.ts). Every
// function takes (db, householdId, ...) and reads only that household's rows. Empty fields are
// left out; the backup uses the database ids as its file-local ids.
import { and, asc, eq, isNull } from 'drizzle-orm';
import {
	FORMAT,
	VERSION,
	type BackupFile,
	type BackupMeal,
	type ExportedMeals,
	type TagRef
} from '#lib/import-export/schema.ts';
import { MEAL_FIELDS } from '#lib/meal-schema.ts';
import { notesText } from '#lib/notes.ts';
import type { Db } from './db/index';
import {
	book,
	meal,
	mealTag,
	mealUrl,
	plannedItem,
	requestedMeal,
	tag,
	tagAlias,
	tagCategory
} from './db/schema';
import type { ReadDb } from './db/write';

type MealRow = typeof meal.$inferSelect & { book_title: string | null };

const FIELDS = ['book_title', ...MEAL_FIELDS, 'external_id'] as const;

type MealFields = Pick<BackupMeal, 'name' | (typeof FIELDS)[number]>;

/** Name and the non-empty optional fields of a meal. */
function mealFields(m: MealRow): MealFields {
	const out: Record<string, unknown> = { name: m.name };
	for (const field of FIELDS) {
		const value = m[field];
		if (value !== null && value !== '') out[field] = value;
	}
	return out as MealFields;
}

async function urlsByMeal(db: ReadDb, householdId: string): Promise<Map<string, string[]>> {
	const out = new Map<string, string[]>();
	for (const u of await db
		.select({ meal_id: mealUrl.meal_id, url: mealUrl.url })
		.from(mealUrl)
		.where(eq(mealUrl.household_id, householdId))
		.orderBy(asc(mealUrl.meal_id), asc(mealUrl.sort_order), asc(mealUrl.id))) {
		out.set(u.meal_id, [...(out.get(u.meal_id) ?? []), u.url]);
	}
	return out;
}

async function tagIdsByMeal(db: ReadDb, householdId: string): Promise<Map<string, string[]>> {
	const out = new Map<string, string[]>();
	for (const r of await db
		.select({ meal_id: mealTag.meal_id, tag_id: mealTag.tag_id })
		.from(mealTag)
		.innerJoin(tag, eq(tag.id, mealTag.tag_id))
		.where(eq(mealTag.household_id, householdId))
		.orderBy(asc(mealTag.meal_id), asc(tag.normalized), asc(tag.id))) {
		out.set(r.meal_id, [...(out.get(r.meal_id) ?? []), r.tag_id]);
	}
	return out;
}

async function listMealRows(
	db: ReadDb,
	householdId: string,
	activeOnly: boolean
): Promise<MealRow[]> {
	const rows = await db
		.select({ meal, book_title: book.title })
		.from(meal)
		.leftJoin(book, and(eq(book.id, meal.book_id), eq(book.household_id, householdId)))
		.where(
			and(eq(meal.household_id, householdId), activeOnly ? isNull(meal.archived_at) : undefined)
		)
		.orderBy(asc(meal.name_normalized), asc(meal.created_at), asc(meal.id));
	return rows.map((row) => ({ ...row.meal, book_title: row.book_title }));
}

/** Every export reads one consistent snapshot of the household. */
function snapshot<T>(db: Db, read: (tx: ReadDb) => Promise<T>): Promise<T> {
	return db.transaction(read, { isolationLevel: 'repeatable read', accessMode: 'read only' });
}

/** The agent format: active meals with their URLs and tags as names (with category if any), and
 * the notes as plain text: only the backup keeps their formatting. */
export function exportMeals(db: Db, householdId: string): Promise<ExportedMeals> {
	return snapshot(db, async (tx) => {
		const categories = new Map(
			(
				await tx
					.select({ id: tagCategory.id, name: tagCategory.name })
					.from(tagCategory)
					.where(eq(tagCategory.household_id, householdId))
			).map((c) => [c.id, c.name])
		);
		const tags = new Map<string, TagRef>(
			(
				await tx
					.select({ id: tag.id, name: tag.name, category_id: tag.category_id })
					.from(tag)
					.where(eq(tag.household_id, householdId))
			).map((t) => {
				const category = t.category_id ? categories.get(t.category_id) : undefined;
				return [t.id, category ? { name: t.name, category } : t.name];
			})
		);
		const urls = await urlsByMeal(tx, householdId);
		const tagIds = await tagIdsByMeal(tx, householdId);
		const meals = await listMealRows(tx, householdId, true);
		return {
			format: FORMAT,
			version: VERSION,
			kind: 'meals',
			meals: meals.map((m) => ({
				...mealFields(m),
				notes: notesText(m.notes) || undefined,
				urls: urls.get(m.id) ?? [],
				tags: (tagIds.get(m.id) ?? []).flatMap((id) => tags.get(id) ?? [])
			}))
		};
	});
}

/** The full backup: everything a restore needs, with ids local to the file. */
export function exportBackup(db: Db, householdId: string, now: Date): Promise<BackupFile> {
	return snapshot(db, async (tx) => {
		const aliases = new Map<string, string[]>();
		for (const a of await tx
			.select({ tag_id: tagAlias.tag_id, name: tagAlias.name })
			.from(tagAlias)
			.where(eq(tagAlias.household_id, householdId))
			.orderBy(asc(tagAlias.normalized), asc(tagAlias.id))) {
			aliases.set(a.tag_id, [...(aliases.get(a.tag_id) ?? []), a.name]);
		}
		const urls = await urlsByMeal(tx, householdId);
		const tagIds = await tagIdsByMeal(tx, householdId);
		const books = await tx
			.select({ title: book.title, author: book.author })
			.from(book)
			.where(eq(book.household_id, householdId))
			.orderBy(asc(book.title_normalized), asc(book.id));
		const categories = await tx
			.select({ id: tagCategory.id, name: tagCategory.name })
			.from(tagCategory)
			.where(eq(tagCategory.household_id, householdId))
			.orderBy(asc(tagCategory.normalized), asc(tagCategory.id));
		const tags = await tx
			.select({ id: tag.id, name: tag.name, category_id: tag.category_id })
			.from(tag)
			.where(eq(tag.household_id, householdId))
			.orderBy(asc(tag.normalized), asc(tag.id));
		const meals = await listMealRows(tx, householdId, false);
		const requests = await tx
			.select({
				meal_id: requestedMeal.meal_id,
				note: requestedMeal.note,
				requested_at: requestedMeal.requested_at
			})
			.from(requestedMeal)
			.where(eq(requestedMeal.household_id, householdId))
			.orderBy(asc(requestedMeal.requested_at), asc(requestedMeal.id));
		const plannedItems = await tx
			.select({
				date: plannedItem.date,
				slot: plannedItem.slot,
				meal_id: plannedItem.meal_id,
				sort_order: plannedItem.sort_order,
				note: plannedItem.note
			})
			.from(plannedItem)
			.where(eq(plannedItem.household_id, householdId))
			.orderBy(
				asc(plannedItem.date),
				asc(plannedItem.slot),
				asc(plannedItem.sort_order),
				asc(plannedItem.id)
			);
		return {
			format: FORMAT,
			version: VERSION,
			kind: 'backup',
			exported_at: now.toISOString(),
			books,
			categories,
			tags: tags.map((t) => ({ ...t, aliases: aliases.get(t.id) ?? [] })),
			meals: meals.map((m) => ({
				id: m.id,
				...mealFields(m),
				urls: urls.get(m.id) ?? [],
				tag_ids: tagIds.get(m.id) ?? [],
				liked: m.liked,
				archived_at: m.archived_at ? m.archived_at.toISOString() : null,
				created_at: m.created_at.toISOString()
			})),
			requests: requests.map((r) => ({ ...r, requested_at: r.requested_at.toISOString() })),
			planned_items: plannedItems
		};
	});
}
