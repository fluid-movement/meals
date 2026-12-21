// Tag data access. Every function takes (db, householdId, ...): householdId always comes from
// locals, and every id referenced in a write (tag, category, meal) is verified to belong to it.
import { and, asc, count, eq, inArray, ne, sql } from 'drizzle-orm';
import { normalizeName } from '#lib/normalize.ts';
import type { Db } from './db/index';
import { meal, mealTag, tag, tagAlias, tagCategory } from './db/schema';

export type Tag = typeof tag.$inferSelect;
export type TagCategory = typeof tagCategory.$inferSelect;
export type TagListItem = {
	id: string;
	name: string;
	category_id: string | null;
	aliases: string[];
	meal_count: number;
};
export type MealTag = Pick<Tag, 'id' | 'name' | 'category_id'>;

/** Anything that can select: the db or a transaction. */
type Reader = Pick<Db, 'select'>;

const tagIn = (householdId: string, id: string) =>
	and(eq(tag.id, id), eq(tag.household_id, householdId));
const categoryIn = (householdId: string, id: string) =>
	and(eq(tagCategory.id, id), eq(tagCategory.household_id, householdId));

function getTag(db: Reader, householdId: string, id: string): Tag | undefined {
	return db.select().from(tag).where(tagIn(householdId, id)).get();
}

function categoryExists(db: Db, householdId: string, id: string): boolean {
	return !!db
		.select({ id: tagCategory.id })
		.from(tagCategory)
		.where(categoryIn(householdId, id))
		.get();
}

/** The tag whose normalized name or alias equals the given name's, or undefined. */
export function resolveTag(db: Reader, householdId: string, name: string): Tag | undefined {
	const normalized = normalizeName(name);
	if (!normalized) return undefined;
	const direct = db
		.select()
		.from(tag)
		.where(and(eq(tag.household_id, householdId), eq(tag.normalized, normalized)))
		.get();
	if (direct) return direct;
	const alias = db
		.select({ tag_id: tagAlias.tag_id })
		.from(tagAlias)
		.where(and(eq(tagAlias.household_id, householdId), eq(tagAlias.normalized, normalized)))
		.get();
	return alias ? getTag(db, householdId, alias.tag_id) : undefined;
}

/**
 * Creates a tag, or returns the existing tag when the name equals a tag or alias. Returns
 * undefined for a blank name or a category outside the household.
 */
export function createTag(
	db: Db,
	householdId: string,
	name: string,
	categoryId: string | null = null
): Tag | undefined {
	const trimmed = name.trim().replace(/\s+/g, ' ');
	const normalized = normalizeName(trimmed);
	if (!normalized) return undefined;
	if (categoryId && !categoryExists(db, householdId, categoryId)) return undefined;
	return db.transaction((tx) => {
		const existing = resolveTag(tx, householdId, trimmed);
		if (existing) return existing;
		const [row] = tx
			.insert(tag)
			.values({
				household_id: householdId,
				name: trimmed,
				normalized,
				category_id: categoryId || null
			})
			.returning()
			.all();
		return row;
	});
}

export type RenameResult = 'ok' | 'not_found' | 'conflict' | 'blank';

/**
 * Renames a tag and keeps the old name as an alias, so imports using it still resolve. A name
 * that equals another tag or alias is a conflict (merge instead). A change of case or accents only
 * just updates the display name.
 */
export function renameTag(db: Db, householdId: string, id: string, name: string): RenameResult {
	const trimmed = name.trim().replace(/\s+/g, ' ');
	const normalized = normalizeName(trimmed);
	if (!normalized) return 'blank';
	return db.transaction((tx) => {
		const current = tx.select().from(tag).where(tagIn(householdId, id)).get();
		if (!current) return 'not_found';
		const clash = resolveTag(tx, householdId, trimmed);
		if (clash && clash.id !== id) return 'conflict';
		if (normalized === current.normalized) {
			tx.update(tag).set({ name: trimmed }).where(tagIn(householdId, id)).run();
			return 'ok';
		}
		// The new name may be one of this tag's own aliases: it stops being an alias.
		tx.delete(tagAlias)
			.where(
				and(
					eq(tagAlias.household_id, householdId),
					eq(tagAlias.tag_id, id),
					eq(tagAlias.normalized, normalized)
				)
			)
			.run();
		tx.update(tag).set({ name: trimmed, normalized }).where(tagIn(householdId, id)).run();
		tx.insert(tagAlias)
			.values({
				household_id: householdId,
				tag_id: id,
				name: current.name,
				normalized: current.normalized
			})
			.onConflictDoNothing()
			.run();
		return 'ok';
	});
}

/** Sets or clears (null) a tag's category. False if the tag or category is not in the household. */
export function setCategory(
	db: Db,
	householdId: string,
	tagId: string,
	categoryId: string | null
): boolean {
	if (categoryId && !categoryExists(db, householdId, categoryId)) return false;
	return (
		db
			.update(tag)
			.set({ category_id: categoryId })
			.where(tagIn(householdId, tagId))
			.returning({ id: tag.id })
			.all().length > 0
	);
}

/** Deletes a tag with its aliases and meal links. False if it is not in the household. */
export function deleteTag(db: Db, householdId: string, id: string): boolean {
	return db.transaction((tx) => {
		if (!tx.select({ id: tag.id }).from(tag).where(tagIn(householdId, id)).get()) return false;
		tx.delete(mealTag)
			.where(and(eq(mealTag.tag_id, id), eq(mealTag.household_id, householdId)))
			.run();
		tx.delete(tagAlias)
			.where(and(eq(tagAlias.tag_id, id), eq(tagAlias.household_id, householdId)))
			.run();
		tx.delete(tag).where(tagIn(householdId, id)).run();
		return true;
	});
}

/**
 * Merges the source tag into the target in one transaction: meals are repointed without
 * duplicates, the source's aliases move over, its name becomes an alias of the target, and the
 * target inherits the source's category if it has none. Returns false (and changes nothing) if
 * either tag is outside the household or both are the same.
 */
export function mergeTags(
	db: Db,
	householdId: string,
	sourceId: string,
	targetId: string
): boolean {
	if (sourceId === targetId) return false;
	return db.transaction((tx) => {
		const source = tx.select().from(tag).where(tagIn(householdId, sourceId)).get();
		const target = tx.select().from(tag).where(tagIn(householdId, targetId)).get();
		if (!source || !target) return false;

		tx.run(sql`
			insert or ignore into meal_tag (household_id, meal_id, tag_id)
			select household_id, meal_id, ${targetId} from meal_tag
			where tag_id = ${sourceId} and household_id = ${householdId}
		`);
		tx.delete(mealTag)
			.where(and(eq(mealTag.tag_id, sourceId), eq(mealTag.household_id, householdId)))
			.run();
		tx.update(tagAlias)
			.set({ tag_id: targetId })
			.where(and(eq(tagAlias.tag_id, sourceId), eq(tagAlias.household_id, householdId)))
			.run();
		tx.insert(tagAlias)
			.values({
				household_id: householdId,
				tag_id: targetId,
				name: source.name,
				normalized: source.normalized
			})
			.onConflictDoNothing()
			.run();
		if (!target.category_id && source.category_id) {
			tx.update(tag)
				.set({ category_id: source.category_id })
				.where(tagIn(householdId, targetId))
				.run();
		}
		tx.delete(tag).where(tagIn(householdId, sourceId)).run();
		return true;
	});
}

/** All tags of the household with aliases and the number of meals using them. */
export function listTags(db: Db, householdId: string): TagListItem[] {
	const tags = db
		.select({ id: tag.id, name: tag.name, category_id: tag.category_id })
		.from(tag)
		.where(eq(tag.household_id, householdId))
		.orderBy(asc(tag.normalized))
		.all();
	const counts = new Map(
		db
			.select({ tag_id: mealTag.tag_id, n: count() })
			.from(mealTag)
			.where(eq(mealTag.household_id, householdId))
			.groupBy(mealTag.tag_id)
			.all()
			.map((r) => [r.tag_id, r.n])
	);
	const aliases = new Map<string, string[]>();
	for (const a of db
		.select({ tag_id: tagAlias.tag_id, name: tagAlias.name })
		.from(tagAlias)
		.where(eq(tagAlias.household_id, householdId))
		.orderBy(asc(tagAlias.normalized))
		.all()) {
		aliases.set(a.tag_id, [...(aliases.get(a.tag_id) ?? []), a.name]);
	}
	return tags.map((t) => ({
		...t,
		aliases: aliases.get(t.id) ?? [],
		meal_count: counts.get(t.id) ?? 0
	}));
}

/** The tags of one meal (empty if the meal is not in the household), by name. */
export function getMealTags(db: Db, householdId: string, mealId: string): MealTag[] {
	return db
		.select({ id: tag.id, name: tag.name, category_id: tag.category_id })
		.from(mealTag)
		.innerJoin(tag, eq(tag.id, mealTag.tag_id))
		.where(and(eq(mealTag.meal_id, mealId), eq(mealTag.household_id, householdId)))
		.orderBy(asc(tag.normalized))
		.all();
}

/**
 * Replaces the tags of a meal. All ids must belong to the household, otherwise nothing changes
 * and false is returned.
 */
export function setMealTags(
	db: Db,
	householdId: string,
	mealId: string,
	tagIds: string[]
): boolean {
	const ids = [...new Set(tagIds)];
	return db.transaction((tx) => {
		const found = tx
			.select({ id: meal.id })
			.from(meal)
			.where(and(eq(meal.id, mealId), eq(meal.household_id, householdId)))
			.get();
		if (!found) return false;
		if (ids.length > 0) {
			const owned = tx
				.select({ id: tag.id })
				.from(tag)
				.where(and(eq(tag.household_id, householdId), inArray(tag.id, ids)))
				.all();
			if (owned.length !== ids.length) return false;
		}
		tx.delete(mealTag)
			.where(and(eq(mealTag.meal_id, mealId), eq(mealTag.household_id, householdId)))
			.run();
		if (ids.length > 0) {
			tx.insert(mealTag)
				.values(ids.map((tag_id) => ({ household_id: householdId, meal_id: mealId, tag_id })))
				.run();
		}
		return true;
	});
}

/**
 * Applies the tags chosen in the meal form: existing ids are kept, new names are created (or
 * resolved to the tag or alias they equal) with their optional category. Entries that cannot be
 * created (foreign category) are skipped. False if the meal or an id is outside the household.
 */
export function applyPickedTags(
	db: Db,
	householdId: string,
	mealId: string,
	picked: { id: string | null; name: string; category_id: string | null }[]
): boolean {
	const ids: string[] = [];
	for (const p of picked) {
		if (p.id) {
			ids.push(p.id);
		} else {
			const created = createTag(db, householdId, p.name, p.category_id);
			if (created) ids.push(created.id);
		}
	}
	return setMealTags(db, householdId, mealId, ids);
}

// ---- categories ----

export function listCategories(db: Db, householdId: string): TagCategory[] {
	return db
		.select()
		.from(tagCategory)
		.where(eq(tagCategory.household_id, householdId))
		.orderBy(asc(tagCategory.normalized))
		.all();
}

/** Creates a category, or returns the existing one with the same normalized name. */
export function createCategory(db: Db, householdId: string, name: string): TagCategory | undefined {
	const trimmed = name.trim().replace(/\s+/g, ' ');
	const normalized = normalizeName(trimmed);
	if (!normalized) return undefined;
	return db.transaction((tx) => {
		const existing = tx
			.select()
			.from(tagCategory)
			.where(and(eq(tagCategory.household_id, householdId), eq(tagCategory.normalized, normalized)))
			.get();
		if (existing) return existing;
		const [row] = tx
			.insert(tagCategory)
			.values({ household_id: householdId, name: trimmed, normalized })
			.returning()
			.all();
		return row;
	});
}

/** Renames a category. 'conflict' if another category already has that normalized name. */
export function renameCategory(
	db: Db,
	householdId: string,
	id: string,
	name: string
): RenameResult {
	const trimmed = name.trim().replace(/\s+/g, ' ');
	const normalized = normalizeName(trimmed);
	if (!normalized) return 'blank';
	return db.transaction((tx) => {
		if (
			!tx.select({ id: tagCategory.id }).from(tagCategory).where(categoryIn(householdId, id)).get()
		) {
			return 'not_found';
		}
		const clash = tx
			.select({ id: tagCategory.id })
			.from(tagCategory)
			.where(
				and(
					eq(tagCategory.household_id, householdId),
					eq(tagCategory.normalized, normalized),
					ne(tagCategory.id, id)
				)
			)
			.get();
		if (clash) return 'conflict';
		tx.update(tagCategory)
			.set({ name: trimmed, normalized })
			.where(categoryIn(householdId, id))
			.run();
		return 'ok';
	});
}

/**
 * Moves all tags of the source category to the target and deletes the source. Tag names are
 * unique per household, so the move cannot produce same-name duplicates. False if either
 * category is outside the household or both are the same.
 */
export function mergeCategories(
	db: Db,
	householdId: string,
	sourceId: string,
	targetId: string
): boolean {
	if (sourceId === targetId) return false;
	return db.transaction((tx) => {
		if (
			!tx
				.select({ id: tagCategory.id })
				.from(tagCategory)
				.where(categoryIn(householdId, sourceId))
				.get() ||
			!tx
				.select({ id: tagCategory.id })
				.from(tagCategory)
				.where(categoryIn(householdId, targetId))
				.get()
		) {
			return false;
		}
		tx.update(tag)
			.set({ category_id: targetId })
			.where(and(eq(tag.household_id, householdId), eq(tag.category_id, sourceId)))
			.run();
		tx.delete(tagCategory).where(categoryIn(householdId, sourceId)).run();
		return true;
	});
}

/** Deletes a category; its tags stay and lose their category. */
export function deleteCategory(db: Db, householdId: string, id: string): boolean {
	return db.transaction((tx) => {
		if (
			!tx.select({ id: tagCategory.id }).from(tagCategory).where(categoryIn(householdId, id)).get()
		) {
			return false;
		}
		tx.update(tag)
			.set({ category_id: null })
			.where(and(eq(tag.household_id, householdId), eq(tag.category_id, id)))
			.run();
		tx.delete(tagCategory).where(categoryIn(householdId, id)).run();
		return true;
	});
}

// ---- duplicate suggestions (pure) ----

const PLURAL_ENDINGS = ['en', 'er', 'n', 'e', 's'];

/** Normalized name without one common German plural ending (kept if less than 3 chars remain). */
export function pluralStem(normalized: string): string {
	for (const ending of PLURAL_ENDINGS) {
		if (normalized.endsWith(ending) && normalized.length - ending.length >= 3) {
			return normalized.slice(0, -ending.length);
		}
	}
	return normalized;
}

export function levenshtein(a: string, b: string): number {
	let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		const row = [i];
		for (let j = 1; j <= b.length; j++) {
			row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
		}
		prev = row;
	}
	return prev[b.length];
}

export type DuplicateSuggestion<T> = { a: T; b: T; reason: 'plural' | 'similar' };

const MIN_FUZZY_LENGTH = 5;

/**
 * Pairs of names that probably mean the same thing: equal after umlaut folding and stripping a
 * German plural ending (-n, -en, -e, -s, -er), or Levenshtein distance 1-2 between normalized
 * names of at least 5 characters.
 */
export function suggestDuplicates<T extends { name: string }>(
	items: T[]
): DuplicateSuggestion<T>[] {
	const prepared = items.map((item) => {
		const normalized = normalizeName(item.name);
		return { item, normalized, stem: pluralStem(normalized) };
	});
	const out: DuplicateSuggestion<T>[] = [];
	for (let i = 0; i < prepared.length; i++) {
		for (let j = i + 1; j < prepared.length; j++) {
			const x = prepared[i];
			const y = prepared[j];
			if (!x.normalized || !y.normalized) continue;
			if (x.normalized === y.normalized || x.stem === y.stem) {
				out.push({ a: x.item, b: y.item, reason: 'plural' });
			} else if (
				x.normalized.length >= MIN_FUZZY_LENGTH &&
				y.normalized.length >= MIN_FUZZY_LENGTH &&
				levenshtein(x.normalized, y.normalized) <= 2
			) {
				out.push({ a: x.item, b: y.item, reason: 'similar' });
			}
		}
	}
	return out;
}
