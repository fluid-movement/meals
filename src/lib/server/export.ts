// Export of a household as a meal-inspo JSON file (see #lib/import-export/schema.ts). Every
// function takes (db, householdId, ...) and reads only that household's rows. Empty fields are
// left out; the backup uses the database ids as its file-local ids.
import { and, asc, eq, isNull } from 'drizzle-orm';
import {
	FORMAT,
	VERSION,
	type AgentFile,
	type AgentMeal,
	type BackupFile,
	type TagRef
} from '#lib/import-export/schema.ts';
import type { Db } from './db/index';
import {
	meal,
	mealTag,
	mealUrl,
	plannedItem,
	requestedMeal,
	tag,
	tagAlias,
	tagCategory
} from './db/schema';

type MealRow = typeof meal.$inferSelect;

const FIELDS = [
	'book_title',
	'book_page',
	'notes',
	'effort',
	'prep_minutes',
	'cook_minutes',
	'servings',
	'image',
	'external_id'
] as const;

type MealFields = Pick<AgentMeal, 'name' | (typeof FIELDS)[number]>;

/** Name and the non-empty optional fields of a meal. */
function mealFields(m: MealRow): MealFields {
	const out: Record<string, string | number> = { name: m.name };
	for (const field of FIELDS) {
		const value = m[field];
		if (value !== null && value !== '') out[field] = value;
	}
	return out as MealFields;
}

function urlsByMeal(db: Db, householdId: string): Map<string, string[]> {
	const out = new Map<string, string[]>();
	for (const u of db
		.select({ meal_id: mealUrl.meal_id, url: mealUrl.url })
		.from(mealUrl)
		.where(eq(mealUrl.household_id, householdId))
		.orderBy(asc(mealUrl.sort_order), asc(mealUrl.id))
		.all()) {
		out.set(u.meal_id, [...(out.get(u.meal_id) ?? []), u.url]);
	}
	return out;
}

function tagIdsByMeal(db: Db, householdId: string): Map<string, string[]> {
	const out = new Map<string, string[]>();
	for (const r of db
		.select({ meal_id: mealTag.meal_id, tag_id: mealTag.tag_id })
		.from(mealTag)
		.innerJoin(tag, eq(tag.id, mealTag.tag_id))
		.where(eq(mealTag.household_id, householdId))
		.orderBy(asc(tag.normalized))
		.all()) {
		out.set(r.meal_id, [...(out.get(r.meal_id) ?? []), r.tag_id]);
	}
	return out;
}

function listMealRows(db: Db, householdId: string, activeOnly: boolean): MealRow[] {
	return db
		.select()
		.from(meal)
		.where(
			and(eq(meal.household_id, householdId), activeOnly ? isNull(meal.archived_at) : undefined)
		)
		.orderBy(asc(meal.name_normalized), asc(meal.created_at))
		.all();
}

/** The agent format: active meals with their URLs and tags as names (with category if any). */
export function exportMeals(db: Db, householdId: string): AgentFile {
	const categories = new Map(
		db
			.select({ id: tagCategory.id, name: tagCategory.name })
			.from(tagCategory)
			.where(eq(tagCategory.household_id, householdId))
			.all()
			.map((c) => [c.id, c.name])
	);
	const tags = new Map<string, TagRef>(
		db
			.select({ id: tag.id, name: tag.name, category_id: tag.category_id })
			.from(tag)
			.where(eq(tag.household_id, householdId))
			.all()
			.map((t) => {
				const category = t.category_id ? categories.get(t.category_id) : undefined;
				return [t.id, category ? { name: t.name, category } : t.name];
			})
	);
	const urls = urlsByMeal(db, householdId);
	const tagIds = tagIdsByMeal(db, householdId);
	return {
		format: FORMAT,
		version: VERSION,
		kind: 'meals',
		meals: listMealRows(db, householdId, true).map((m) => ({
			...mealFields(m),
			urls: urls.get(m.id) ?? [],
			tags: (tagIds.get(m.id) ?? []).flatMap((id) => tags.get(id) ?? [])
		}))
	};
}

/** The full backup: everything a restore needs, with ids local to the file. */
export function exportBackup(db: Db, householdId: string, now: Date): BackupFile {
	const aliases = new Map<string, string[]>();
	for (const a of db
		.select({ tag_id: tagAlias.tag_id, name: tagAlias.name })
		.from(tagAlias)
		.where(eq(tagAlias.household_id, householdId))
		.orderBy(asc(tagAlias.normalized))
		.all()) {
		aliases.set(a.tag_id, [...(aliases.get(a.tag_id) ?? []), a.name]);
	}
	const urls = urlsByMeal(db, householdId);
	const tagIds = tagIdsByMeal(db, householdId);
	return {
		format: FORMAT,
		version: VERSION,
		kind: 'backup',
		exported_at: now.toISOString(),
		categories: db
			.select({ id: tagCategory.id, name: tagCategory.name })
			.from(tagCategory)
			.where(eq(tagCategory.household_id, householdId))
			.orderBy(asc(tagCategory.normalized))
			.all(),
		tags: db
			.select({ id: tag.id, name: tag.name, category_id: tag.category_id })
			.from(tag)
			.where(eq(tag.household_id, householdId))
			.orderBy(asc(tag.normalized))
			.all()
			.map((t) => ({ ...t, aliases: aliases.get(t.id) ?? [] })),
		meals: listMealRows(db, householdId, false).map((m) => ({
			id: m.id,
			...mealFields(m),
			urls: urls.get(m.id) ?? [],
			tag_ids: tagIds.get(m.id) ?? [],
			liked: m.liked,
			archived_at: m.archived_at ? m.archived_at.toISOString() : null,
			created_at: m.created_at.toISOString()
		})),
		requests: db
			.select({
				meal_id: requestedMeal.meal_id,
				note: requestedMeal.note,
				requested_at: requestedMeal.requested_at
			})
			.from(requestedMeal)
			.where(eq(requestedMeal.household_id, householdId))
			.orderBy(asc(requestedMeal.requested_at))
			.all()
			.map((r) => ({ ...r, requested_at: r.requested_at.toISOString() })),
		planned_items: db
			.select({
				date: plannedItem.date,
				slot: plannedItem.slot,
				meal_id: plannedItem.meal_id,
				sort_order: plannedItem.sort_order,
				note: plannedItem.note
			})
			.from(plannedItem)
			.where(eq(plannedItem.household_id, householdId))
			.orderBy(asc(plannedItem.date), asc(plannedItem.slot), asc(plannedItem.sort_order))
			.all()
	};
}
