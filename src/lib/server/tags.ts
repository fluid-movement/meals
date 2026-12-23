// Tag data access. Every function takes (db, householdId, ...): householdId always comes from
// locals, and every id referenced in a write (tag, category, meal) is verified to belong to it.
import { and, asc, count, eq, inArray, ne, sql } from 'drizzle-orm';
import { normalizeName } from '#lib/normalize.ts';
import type { Db } from './db/index';
import { meal, mealTag, tag, tagAlias, tagCategory } from './db/schema';
import { householdWrite, type ReadDb } from './db/write';

export type Tag = typeof tag.$inferSelect;
export type TagCategory = typeof tagCategory.$inferSelect;
export type TagListItem = {
	id: string;
	name: string;
	category_id: string | null;
	aliases: string[];
	/** All meals with the tag, the archived ones included. */
	meal_count: number;
	archived_count: number;
};
export type MealTag = Pick<Tag, 'id' | 'name' | 'category_id'>;

const tagIn = (householdId: string, id: string) =>
	and(eq(tag.id, id), eq(tag.household_id, householdId));
const categoryIn = (householdId: string, id: string) =>
	and(eq(tagCategory.id, id), eq(tagCategory.household_id, householdId));

async function getTag(db: ReadDb, householdId: string, id: string): Promise<Tag | undefined> {
	const [row] = await db.select().from(tag).where(tagIn(householdId, id));
	return row;
}

async function categoryExists(db: ReadDb, householdId: string, id: string): Promise<boolean> {
	const [row] = await db
		.select({ id: tagCategory.id })
		.from(tagCategory)
		.where(categoryIn(householdId, id));
	return !!row;
}

/** The tag whose normalized name or alias equals the given name's, or undefined. */
export async function resolveTag(
	db: ReadDb,
	householdId: string,
	name: string
): Promise<Tag | undefined> {
	const normalized = normalizeName(name);
	if (!normalized) return undefined;
	const [direct] = await db
		.select()
		.from(tag)
		.where(and(eq(tag.household_id, householdId), eq(tag.normalized, normalized)));
	if (direct) return direct;
	const [alias] = await db
		.select({ tag_id: tagAlias.tag_id })
		.from(tagAlias)
		.where(and(eq(tagAlias.household_id, householdId), eq(tagAlias.normalized, normalized)));
	return alias ? getTag(db, householdId, alias.tag_id) : undefined;
}

/** Every name and alias of the household's tags (folded) with the tag it stands for. */
export async function loadTagMap(
	db: ReadDb,
	householdId: string
): Promise<Map<string, Pick<Tag, 'id' | 'name'>>> {
	const tags = await db.select().from(tag).where(eq(tag.household_id, householdId));
	const aliases = await db
		.select({ normalized: tagAlias.normalized, id: tag.id, name: tag.name })
		.from(tagAlias)
		.innerJoin(tag, eq(tag.id, tagAlias.tag_id))
		.where(eq(tagAlias.household_id, householdId));
	// A name wins over an alias, as in resolveTag.
	return new Map(
		[...aliases, ...tags].map(({ normalized, id, name }) => [normalized, { id, name }])
	);
}

/**
 * Creates a tag, or returns the existing tag when the name equals a tag or alias. Returns
 * undefined for a blank name or a category outside the household.
 */
export async function createTag(
	db: ReadDb,
	householdId: string,
	name: string,
	categoryId: string | null = null
): Promise<Tag | undefined> {
	const trimmed = name.trim().replace(/\s+/g, ' ');
	const normalized = normalizeName(trimmed);
	if (!normalized) return undefined;
	return householdWrite(db, householdId, async (tx) => {
		if (categoryId && !(await categoryExists(tx, householdId, categoryId))) return undefined;
		const existing = await resolveTag(tx, householdId, trimmed);
		if (existing) return existing;
		const [row] = await tx
			.insert(tag)
			.values({
				household_id: householdId,
				name: trimmed,
				normalized,
				category_id: categoryId || null
			})
			.onConflictDoNothing()
			.returning();
		return row ?? (await resolveTag(tx, householdId, trimmed));
	});
}

export type UpdateFailure = 'blank' | 'name_taken' | 'not_found';
export type UpdateResult = { ok: true } | { ok: false; reason: UpdateFailure };

const refuse = (reason: UpdateFailure): UpdateResult => ({ ok: false, reason });

/**
 * Saves a tag's name and category (null = none) together. The old name stays as an alias, so
 * imports using it still resolve. A name that equals another tag or alias is taken (merge instead).
 * A change of case or accents only just updates the display name.
 */
export async function updateTag(
	db: ReadDb,
	householdId: string,
	id: string,
	input: { name: string; category_id: string | null }
): Promise<UpdateResult> {
	const name = input.name.trim().replace(/\s+/g, ' ');
	const normalized = normalizeName(name);
	if (!normalized) return refuse('blank');
	return householdWrite(db, householdId, async (tx) => {
		const current = await getTag(tx, householdId, id);
		if (!current) return refuse('not_found');
		const clash = await resolveTag(tx, householdId, name);
		if (clash && clash.id !== id) return refuse('name_taken');
		if (input.category_id && !(await categoryExists(tx, householdId, input.category_id))) {
			return refuse('not_found');
		}
		await tx
			.update(tag)
			.set({ name, normalized, category_id: input.category_id })
			.where(tagIn(householdId, id));
		if (normalized === current.normalized) return { ok: true };
		// The new name may be one of this tag's own aliases: it stops being an alias.
		await tx
			.delete(tagAlias)
			.where(
				and(
					eq(tagAlias.household_id, householdId),
					eq(tagAlias.tag_id, id),
					eq(tagAlias.normalized, normalized)
				)
			);
		await tx
			.insert(tagAlias)
			.values({
				household_id: householdId,
				tag_id: id,
				name: current.name,
				normalized: current.normalized
			})
			.onConflictDoNothing();
		return { ok: true };
	});
}

/** Gives a tag another name. False if a tag or alias has it, or the tag is not in the household. */
export async function addTagAlias(
	db: ReadDb,
	householdId: string,
	tagId: string,
	name: string
): Promise<boolean> {
	const trimmed = name.trim().replace(/\s+/g, ' ');
	const normalized = normalizeName(trimmed);
	if (!normalized) return false;
	return householdWrite(db, householdId, async (tx) => {
		if (!(await getTag(tx, householdId, tagId))) return false;
		if (await resolveTag(tx, householdId, trimmed)) return false;
		await tx
			.insert(tagAlias)
			.values({ household_id: householdId, tag_id: tagId, name: trimmed, normalized });
		return true;
	});
}

/** Deletes a tag with its aliases and meal links. False if it is not in the household. */
export function deleteTag(db: ReadDb, householdId: string, id: string): Promise<boolean> {
	return householdWrite(db, householdId, async (tx) => {
		if (!(await getTag(tx, householdId, id))) return false;
		await tx
			.delete(mealTag)
			.where(and(eq(mealTag.tag_id, id), eq(mealTag.household_id, householdId)));
		await tx
			.delete(tagAlias)
			.where(and(eq(tagAlias.tag_id, id), eq(tagAlias.household_id, householdId)));
		await tx.delete(tag).where(tagIn(householdId, id));
		return true;
	});
}

/**
 * Merges the source tag into the target in one transaction: meals are repointed without
 * duplicates, the source's aliases move over, its name becomes an alias of the target, and the
 * target inherits the source's category if it has none. Returns false (and changes nothing) if
 * either tag is outside the household or both are the same.
 */
export async function mergeTags(
	db: ReadDb,
	householdId: string,
	sourceId: string,
	targetId: string
): Promise<boolean> {
	if (sourceId === targetId) return false;
	return householdWrite(db, householdId, async (tx) => {
		const source = await getTag(tx, householdId, sourceId);
		const target = await getTag(tx, householdId, targetId);
		if (!source || !target) return false;

		await tx.execute(sql`
			insert into meal_tag (household_id, meal_id, tag_id)
			select household_id, meal_id, ${targetId}::text from meal_tag
			where tag_id = ${sourceId} and household_id = ${householdId}
			on conflict do nothing
		`);
		await tx
			.delete(mealTag)
			.where(and(eq(mealTag.tag_id, sourceId), eq(mealTag.household_id, householdId)));
		await tx
			.update(tagAlias)
			.set({ tag_id: targetId })
			.where(and(eq(tagAlias.tag_id, sourceId), eq(tagAlias.household_id, householdId)));
		await tx
			.insert(tagAlias)
			.values({
				household_id: householdId,
				tag_id: targetId,
				name: source.name,
				normalized: source.normalized
			})
			.onConflictDoNothing();
		if (!target.category_id && source.category_id) {
			await tx
				.update(tag)
				.set({ category_id: source.category_id })
				.where(tagIn(householdId, targetId));
		}
		await tx.delete(tag).where(tagIn(householdId, sourceId));
		return true;
	});
}

/** All tags of the household with aliases and the numbers of meals using them. */
export async function listTags(db: ReadDb, householdId: string): Promise<TagListItem[]> {
	const tags = await db
		.select({ id: tag.id, name: tag.name, category_id: tag.category_id })
		.from(tag)
		.where(eq(tag.household_id, householdId))
		.orderBy(asc(tag.normalized), asc(tag.id));
	const counts = new Map(
		(
			await db
				// count() of a column skips nulls, so the second one counts the archived meals.
				.select({ tag_id: mealTag.tag_id, n: count(), archived: count(meal.archived_at) })
				.from(mealTag)
				.innerJoin(meal, and(eq(meal.id, mealTag.meal_id), eq(meal.household_id, householdId)))
				.where(eq(mealTag.household_id, householdId))
				.groupBy(mealTag.tag_id)
		).map((r) => [r.tag_id, r])
	);
	const aliases = new Map<string, string[]>();
	for (const a of await db
		.select({ tag_id: tagAlias.tag_id, name: tagAlias.name })
		.from(tagAlias)
		.where(eq(tagAlias.household_id, householdId))
		.orderBy(asc(tagAlias.normalized), asc(tagAlias.id))) {
		aliases.set(a.tag_id, [...(aliases.get(a.tag_id) ?? []), a.name]);
	}
	return tags.map((t) => ({
		...t,
		aliases: aliases.get(t.id) ?? [],
		meal_count: counts.get(t.id)?.n ?? 0,
		archived_count: counts.get(t.id)?.archived ?? 0
	}));
}

/** The tags of one meal (empty if the meal is not in the household), by name. */
export function getMealTags(db: ReadDb, householdId: string, mealId: string): Promise<MealTag[]> {
	return db
		.select({ id: tag.id, name: tag.name, category_id: tag.category_id })
		.from(mealTag)
		.innerJoin(tag, eq(tag.id, mealTag.tag_id))
		.where(and(eq(mealTag.meal_id, mealId), eq(mealTag.household_id, householdId)))
		.orderBy(asc(tag.normalized), asc(tag.id));
}

/**
 * Replaces the tags of a meal. Ids that are not tags of the household (deleted, merged or foreign)
 * are left out. False, and nothing changes, if the meal is not in the household.
 */
export function setMealTags(
	db: ReadDb,
	householdId: string,
	mealId: string,
	tagIds: string[]
): Promise<boolean> {
	return householdWrite(db, householdId, async (tx) => {
		const [found] = await tx
			.select({ id: meal.id })
			.from(meal)
			.where(and(eq(meal.id, mealId), eq(meal.household_id, householdId)));
		if (!found) return false;
		const owned =
			tagIds.length > 0
				? await tx
						.select({ id: tag.id })
						.from(tag)
						.where(and(eq(tag.household_id, householdId), inArray(tag.id, tagIds)))
				: [];
		await tx
			.delete(mealTag)
			.where(and(eq(mealTag.meal_id, mealId), eq(mealTag.household_id, householdId)));
		if (owned.length > 0) {
			await tx
				.insert(mealTag)
				.values(
					owned.map(({ id }) => ({ household_id: householdId, meal_id: mealId, tag_id: id }))
				);
		}
		return true;
	});
}

/**
 * Applies the tags chosen in the meal form: existing ids are kept; an id that is gone (or foreign)
 * is resolved by its name or alias, so a merged tag becomes the surviving one, and is never
 * re-created. New names are created (or resolved) with their optional category, without it if
 * the category is gone. Call it inside householdWrite (see saveMeal). False if the meal is not in
 * the household.
 */
export async function applyPickedTags(
	tx: Db,
	householdId: string,
	mealId: string,
	picked: { id: string | null; name: string; category_id: string | null }[]
): Promise<boolean> {
	const ids: string[] = [];
	for (const p of picked) {
		let found: Tag | undefined;
		if (p.id) {
			found = (await getTag(tx, householdId, p.id)) ?? (await resolveTag(tx, householdId, p.name));
		} else {
			const category =
				p.category_id && (await categoryExists(tx, householdId, p.category_id))
					? p.category_id
					: null;
			found = await createTag(tx, householdId, p.name, category);
		}
		if (found) ids.push(found.id);
	}
	return setMealTags(tx, householdId, mealId, ids);
}

// ---- categories ----

export function listCategories(db: ReadDb, householdId: string): Promise<TagCategory[]> {
	return db
		.select()
		.from(tagCategory)
		.where(eq(tagCategory.household_id, householdId))
		.orderBy(asc(tagCategory.normalized), asc(tagCategory.id));
}

/** Creates a category, or returns the existing one with the same normalized name. */
export async function createCategory(
	db: ReadDb,
	householdId: string,
	name: string
): Promise<TagCategory | undefined> {
	const trimmed = name.trim().replace(/\s+/g, ' ');
	const normalized = normalizeName(trimmed);
	if (!normalized) return undefined;
	const byName = and(
		eq(tagCategory.household_id, householdId),
		eq(tagCategory.normalized, normalized)
	);
	return householdWrite(db, householdId, async (tx) => {
		const [existing] = await tx.select().from(tagCategory).where(byName);
		if (existing) return existing;
		const [row] = await tx
			.insert(tagCategory)
			.values({ household_id: householdId, name: trimmed, normalized })
			.onConflictDoNothing()
			.returning();
		return row ?? (await tx.select().from(tagCategory).where(byName))[0];
	});
}

/** Renames a category. The name is taken if another category has the same normalized name. */
export async function renameCategory(
	db: ReadDb,
	householdId: string,
	id: string,
	name: string
): Promise<UpdateResult> {
	const trimmed = name.trim().replace(/\s+/g, ' ');
	const normalized = normalizeName(trimmed);
	if (!normalized) return refuse('blank');
	return householdWrite(db, householdId, async (tx) => {
		if (!(await categoryExists(tx, householdId, id))) return refuse('not_found');
		const [clash] = await tx
			.select({ id: tagCategory.id })
			.from(tagCategory)
			.where(
				and(
					eq(tagCategory.household_id, householdId),
					eq(tagCategory.normalized, normalized),
					ne(tagCategory.id, id)
				)
			);
		if (clash) return refuse('name_taken');
		await tx
			.update(tagCategory)
			.set({ name: trimmed, normalized })
			.where(categoryIn(householdId, id));
		return { ok: true };
	});
}

/**
 * Moves all tags of the source category to the target and deletes the source. Tag names are
 * unique per household, so the move cannot produce same-name duplicates. False if either
 * category is outside the household or both are the same.
 */
export async function mergeCategories(
	db: ReadDb,
	householdId: string,
	sourceId: string,
	targetId: string
): Promise<boolean> {
	if (sourceId === targetId) return false;
	return householdWrite(db, householdId, async (tx) => {
		if (
			!(await categoryExists(tx, householdId, sourceId)) ||
			!(await categoryExists(tx, householdId, targetId))
		) {
			return false;
		}
		await tx
			.update(tag)
			.set({ category_id: targetId })
			.where(and(eq(tag.household_id, householdId), eq(tag.category_id, sourceId)));
		await tx.delete(tagCategory).where(categoryIn(householdId, sourceId));
		return true;
	});
}

/** Deletes a category; its tags stay and lose their category. */
export function deleteCategory(db: ReadDb, householdId: string, id: string): Promise<boolean> {
	return householdWrite(db, householdId, async (tx) => {
		if (!(await categoryExists(tx, householdId, id))) return false;
		await tx
			.update(tag)
			.set({ category_id: null })
			.where(and(eq(tag.household_id, householdId), eq(tag.category_id, id)));
		await tx.delete(tagCategory).where(categoryIn(householdId, id));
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
