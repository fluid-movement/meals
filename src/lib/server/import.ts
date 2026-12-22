// Import of meal-inspo JSON files (see #lib/import-export/schema.ts). Every function takes
// (db, householdId, ...): householdId always comes from locals, and every read and write is scoped
// to it. An import is parse -> plan (the dry run) -> apply; apply runs in the same transaction as
// the plan, and a file with any error writes nothing.
import { and, asc, count, eq } from 'drizzle-orm';
import type { z } from 'zod';
import { de, t } from '#lib/i18n/de.ts';
import {
	agentMealSchema,
	backupCategorySchema,
	backupMealSchema,
	backupPlannedItemSchema,
	backupRequestSchema,
	backupTagSchema,
	FORMAT,
	MAX_ALIASES_PER_TAG,
	MAX_CATEGORIES,
	MAX_IMPORT_BYTES,
	MAX_MEALS,
	MAX_PLANNED_ITEMS,
	MAX_REQUESTS,
	MAX_TAGS,
	MAX_TAGS_PER_MEAL,
	VERSION,
	type AgentMeal,
	type BackupFile,
	type TagRef
} from '#lib/import-export/schema.ts';
import { MEAL_LIMITS } from '#lib/meal-schema.ts';
import { normalizeName, normalizeUrl } from '#lib/normalize.ts';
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
import { lockImport, lockPlan, lockTags } from './locks';
import { resolveTag } from './tags';

type Tx = Db;

const e = de.data.errors;

export const importModes = ['skip', 'merge', 'overwrite'] as const;
export type ImportMode = (typeof importModes)[number];

export function isImportMode(value: unknown): value is ImportMode {
	return typeof value === 'string' && (importModes as readonly string[]).includes(value);
}

export type ImportKind = 'meals' | 'backup';
export type ImportSection = 'file' | 'meals' | 'categories' | 'tags' | 'requests' | 'planned_items';
export type RowStatus = 'new' | 'duplicate' | 'conflict' | 'error';
export type RowAction = 'create' | 'skip' | 'merge' | 'overwrite' | 'none';

export type RowError = {
	section: ImportSection;
	/** 0-based index in the section's array; null for file-level problems. */
	index: number | null;
	label: string | null;
	messages: string[];
};

export type MealRowReport = {
	index: number;
	name: string;
	status: RowStatus;
	/** What confirming would do with this row in the chosen mode. */
	action: RowAction;
	match: { kind: 'existing'; id: string; name: string } | { kind: 'file'; index: number } | null;
	/** Fields where both the file and the existing meal have a different non-empty value. */
	conflicts: string[];
};

export type ImportReport = {
	/** False when the file is refused or has errors: then nothing is (or would be) written. */
	ok: boolean;
	kind: ImportKind | null;
	mode: ImportMode;
	dryRun: boolean;
	applied: boolean;
	/** File-level refusal (German). */
	error: string | null;
	errors: RowError[];
	rows: MealRowReport[];
	counts: Record<RowStatus, number>;
	/** Tags that the import would create (dry run) or created. */
	newTags: string[];
	backup: {
		categories: number;
		tags: number;
		aliases: number;
		requests: number;
		planned_items: number;
	} | null;
	result: { created: number; updated: number; skipped: number } | null;
};

// ---------- parse ----------

type ParsedAgent = { kind: 'meals'; meals: (AgentMeal | null)[]; names: string[] };
type ParsedBackup = { kind: 'backup'; file: BackupFile | null; names: string[] };
type Parsed = (ParsedAgent | ParsedBackup) & { errors: RowError[] };
type ParseResult = { ok: false; error: string } | ({ ok: true } & Parsed);

/** Marks issues without a German message of their own, so they get the generic one. */
const NO_MESSAGE = '\u0000';

function issueMessages(error: z.ZodError): string[] {
	return error.issues.map((issue) =>
		issue.message === NO_MESSAGE
			? t('data.errors.invalidValue', { path: issue.path.join('.') || '?' })
			: issue.message
	);
}

function labelOf(row: unknown): string | null {
	if (row && typeof row === 'object' && 'name' in row && typeof row.name === 'string') {
		return row.name.trim() || null;
	}
	return null;
}

function parseRows<S extends z.ZodType>(
	schema: S,
	rows: unknown[],
	section: ImportSection,
	errors: RowError[]
): (z.output<S> | null)[] {
	return rows.map((row, index) => {
		const result = schema.safeParse(row, { error: () => NO_MESSAGE });
		if (result.success) return result.data;
		errors.push({ section, index, label: labelOf(row), messages: issueMessages(result.error) });
		return null;
	});
}

function byteLength(input: string | Uint8Array): number {
	return typeof input === 'string' ? Buffer.byteLength(input, 'utf8') : input.byteLength;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
	!!value && typeof value === 'object' && !Array.isArray(value);

/**
 * The first count limit a file breaks, as a German message. Works on the raw rows, so such a file
 * is refused before any row is validated or any database work is done.
 */
function overLimit(data: Record<string, unknown>, meals: unknown[]): string | null {
	const rows = (field: string): unknown[] => {
		const value = data[field];
		return Array.isArray(value) ? value : [];
	};
	const tooMany = (what: string, max: number) => t('data.errors.tooManyEntries', { what, max });
	if (rows('categories').length > MAX_CATEGORIES) return tooMany(e.categories, MAX_CATEGORIES);
	if (rows('tags').length > MAX_TAGS) return tooMany(e.tags, MAX_TAGS);
	if (rows('requests').length > MAX_REQUESTS) return tooMany(e.requests, MAX_REQUESTS);

	const inRow = (row: unknown, i: number, field: string, what: string, max: number) => {
		const value = isObject(row) ? row[field] : undefined;
		if (!Array.isArray(value) || value.length <= max) return null;
		const name = labelOf(row) ?? t('data.row', { n: i + 1 });
		return t('data.errors.tooManyInRow', { name, what, max });
	};
	const names = new Set<string>();
	for (const [i, row] of meals.entries()) {
		const error =
			inRow(row, i, 'urls', e.links, MEAL_LIMITS.urls) ??
			inRow(row, i, 'tags', e.tags, MAX_TAGS_PER_MEAL) ??
			inRow(row, i, 'tag_ids', e.tags, MAX_TAGS_PER_MEAL);
		if (error) return error;
		if (!isObject(row) || !Array.isArray(row.tags)) continue;
		for (const ref of row.tags) {
			const name: unknown = isObject(ref) ? ref.name : ref;
			if (typeof name === 'string') names.add(normalizeName(name));
		}
		if (names.size > MAX_TAGS) return tooMany(e.tags, MAX_TAGS);
	}
	for (const [i, row] of rows('tags').entries()) {
		const error = inRow(row, i, 'aliases', e.aliases, MAX_ALIASES_PER_TAG);
		if (error) return error;
	}
	return null;
}

/**
 * Checks size, JSON, envelope and limits, then validates every row on its own so each bad row
 * gets its own errors. A file-level problem returns { ok: false, error }.
 */
export function parseImport(input: string | Uint8Array): ParseResult {
	if (byteLength(input) > MAX_IMPORT_BYTES) return { ok: false, error: e.tooLarge };
	let data: unknown;
	try {
		data = JSON.parse(typeof input === 'string' ? input : new TextDecoder().decode(input));
	} catch {
		return { ok: false, error: e.invalidJson };
	}
	if (!isObject(data) || data.format !== FORMAT) return { ok: false, error: e.wrongFormat };
	if (data.version !== VERSION) return { ok: false, error: e.version };
	const kind = data.kind ?? 'meals';
	if (kind !== 'meals' && kind !== 'backup') return { ok: false, error: e.kind };

	const list = (field: string, required: boolean): unknown[] | string => {
		const value = data[field];
		if (value === undefined && !required) return [];
		return Array.isArray(value) ? value : t('data.errors.structure', { field });
	};
	const meals = list('meals', true);
	if (typeof meals === 'string') return { ok: false, error: meals };
	if (meals.length > MAX_MEALS) {
		return { ok: false, error: t('data.errors.tooManyMeals', { max: MAX_MEALS }) };
	}
	const limit = overLimit(data, meals);
	if (limit) return { ok: false, error: limit };
	const names = meals.map((row, i) => labelOf(row) ?? t('data.row', { n: i + 1 }));
	const errors: RowError[] = [];

	if (kind === 'meals') {
		return {
			ok: true,
			kind,
			names,
			errors,
			meals: parseRows(agentMealSchema, meals, 'meals', errors)
		};
	}

	const sections = {
		categories: list('categories', false),
		tags: list('tags', false),
		requests: list('requests', false),
		planned_items: list('planned_items', false)
	};
	for (const value of Object.values(sections)) {
		if (typeof value === 'string') return { ok: false, error: value };
	}
	const planned = sections.planned_items as unknown[];
	if (planned.length > MAX_PLANNED_ITEMS) {
		return { ok: false, error: t('data.errors.tooManyPlanned', { max: MAX_PLANNED_ITEMS }) };
	}
	const file = {
		format: FORMAT,
		version: VERSION,
		kind: 'backup',
		categories: parseRows(
			backupCategorySchema,
			sections.categories as unknown[],
			'categories',
			errors
		),
		tags: parseRows(backupTagSchema, sections.tags as unknown[], 'tags', errors),
		meals: parseRows(backupMealSchema, meals, 'meals', errors),
		requests: parseRows(backupRequestSchema, sections.requests as unknown[], 'requests', errors),
		planned_items: parseRows(backupPlannedItemSchema, planned, 'planned_items', errors)
	};
	checkReferences(file, errors);
	if (errors.length > 0) return { ok: true, kind, names, errors, file: null };
	return { ok: true, kind, names, errors, file: file as BackupFile };
}

type MaybeBackup = {
	categories: (BackupFile['categories'][number] | null)[];
	tags: (BackupFile['tags'][number] | null)[];
	meals: (BackupFile['meals'][number] | null)[];
	requests: (BackupFile['requests'][number] | null)[];
	planned_items: (BackupFile['planned_items'][number] | null)[];
};

/** Unique ids per section, unique external ids, and every reference points into the file. */
function checkReferences(file: MaybeBackup, errors: RowError[]) {
	const add = (section: ImportSection, index: number, label: string | null, message: string) =>
		errors.push({ section, index, label, messages: [message] });

	const idsOf = (section: 'categories' | 'tags' | 'meals') => {
		const ids = new Set<string>();
		file[section].forEach((row, index) => {
			if (!row) return;
			if (ids.has(row.id))
				add(section, index, row.name, t('data.errors.duplicateId', { id: row.id }));
			ids.add(row.id);
		});
		return ids;
	};
	const categoryIds = idsOf('categories');
	const tagIds = idsOf('tags');
	const mealIds = idsOf('meals');

	file.tags.forEach((row, index) => {
		if (row?.category_id && !categoryIds.has(row.category_id)) {
			add(
				'tags',
				index,
				row.name,
				t('data.errors.unknownRef', { path: 'category_id', id: row.category_id })
			);
		}
	});
	const externalIds = new Set<string>();
	file.meals.forEach((row, index) => {
		if (!row) return;
		for (const id of row.tag_ids) {
			if (!tagIds.has(id))
				add('meals', index, row.name, t('data.errors.unknownRef', { path: 'tag_ids', id }));
		}
		if (row.external_id) {
			if (externalIds.has(row.external_id)) {
				add(
					'meals',
					index,
					row.name,
					t('data.errors.duplicateExternalId', { id: row.external_id })
				);
			}
			externalIds.add(row.external_id);
		}
	});
	const requested = new Set<string>();
	file.requests.forEach((row, index) => {
		if (!row) return;
		if (!mealIds.has(row.meal_id)) {
			add(
				'requests',
				index,
				null,
				t('data.errors.unknownRef', { path: 'meal_id', id: row.meal_id })
			);
		} else if (requested.has(row.meal_id)) {
			add('requests', index, null, e.duplicateRequest);
		}
		requested.add(row.meal_id);
	});
	file.planned_items.forEach((row, index) => {
		if (row && !mealIds.has(row.meal_id)) {
			add(
				'planned_items',
				index,
				null,
				t('data.errors.unknownRef', { path: 'meal_id', id: row.meal_id })
			);
		}
	});
}

// ---------- shared write helpers ----------

const cleanName = (value: string) => value.trim().replace(/\s+/g, ' ');

async function ensureCategory(tx: Tx, householdId: string, name: string): Promise<string> {
	const trimmed = cleanName(name);
	const normalized = normalizeName(trimmed);
	const [existing] = await tx
		.select({ id: tagCategory.id })
		.from(tagCategory)
		.where(and(eq(tagCategory.household_id, householdId), eq(tagCategory.normalized, normalized)));
	if (existing) return existing.id;
	const [created] = await tx
		.insert(tagCategory)
		.values({ household_id: householdId, name: trimmed, normalized })
		.returning({ id: tagCategory.id });
	return created.id;
}

/** The tag a name resolves to (aliases included), created with its category when missing. */
async function ensureTag(
	tx: Tx,
	householdId: string,
	name: string,
	category?: string | null
): Promise<string> {
	const trimmed = cleanName(name);
	const existing = await resolveTag(tx, householdId, trimmed);
	if (existing) return existing.id;
	const [created] = await tx
		.insert(tag)
		.values({
			household_id: householdId,
			name: trimmed,
			normalized: normalizeName(trimmed),
			category_id: category ? await ensureCategory(tx, householdId, category) : null
		})
		.returning({ id: tag.id });
	return created.id;
}

/** ensureTag for each ref, in order (sequential: later refs may resolve to earlier ones). */
async function ensureTags(tx: Tx, householdId: string, refs: TagRef[]): Promise<string[]> {
	const ids: string[] = [];
	for (const ref of refs) {
		ids.push(await ensureTag(tx, householdId, tagRefName(ref), tagRefCategory(ref)));
	}
	return ids;
}

const tagRefName = (ref: TagRef) => (typeof ref === 'string' ? ref : ref.name);
const tagRefCategory = (ref: TagRef) => (typeof ref === 'string' ? null : (ref.category ?? null));

/** Distinct URLs of a row, first occurrence wins (compared normalized). */
function distinctUrls(urls: string[]): string[] {
	const seen = new Set<string>();
	return urls.filter((url) => {
		const key = normalizeUrl(url);
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});
}

async function insertUrls(tx: Tx, householdId: string, mealId: string, urls: string[], start = 0) {
	if (urls.length === 0) return;
	await tx.insert(mealUrl).values(
		urls.map((url, i) => ({
			household_id: householdId,
			meal_id: mealId,
			url,
			url_normalized: normalizeUrl(url),
			sort_order: start + i
		}))
	);
}

async function linkTags(tx: Tx, householdId: string, mealId: string, tagIds: string[]) {
	const ids = [...new Set(tagIds)];
	if (ids.length === 0) return;
	await tx
		.insert(mealTag)
		.values(ids.map((tag_id) => ({ household_id: householdId, meal_id: mealId, tag_id })))
		.onConflictDoNothing();
}

/** Inserts in chunks so large files stay below Postgres' bound-parameter limit (65535). */
function chunked<T>(rows: T[], size = 500): T[][] {
	const out: T[][] = [];
	for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
	return out;
}

/** The meal scalar fields an import reads and writes (name handled separately). */
const FIELDS = [
	'book_title',
	'book_page',
	'notes',
	'effort',
	'prep_minutes',
	'cook_minutes',
	'servings',
	'image'
] as const;

const isBlank = (value: unknown) => value === null || value === undefined || value === '';

function mealValues(row: AgentMeal | BackupFile['meals'][number]) {
	return {
		name: row.name,
		name_normalized: normalizeName(row.name),
		book_title: row.book_title ?? null,
		book_page: row.book_page ?? null,
		notes: row.notes ?? null,
		effort: row.effort ?? null,
		prep_minutes: row.prep_minutes ?? null,
		cook_minutes: row.cook_minutes ?? null,
		servings: row.servings ?? null,
		image: row.image ?? null
	};
}

// ---------- agent format: plan and apply ----------

type ExistingMeal = typeof meal.$inferSelect;

type Index = {
	byExternal: Map<string, ExistingMeal>;
	byName: Map<string, ExistingMeal>;
	byUrl: Map<string, ExistingMeal>;
};

/** All meals of the household (archived too), oldest first, keyed by the three dedupe keys. */
async function loadIndex(tx: Tx, householdId: string): Promise<Index> {
	const meals = await tx
		.select()
		.from(meal)
		.where(eq(meal.household_id, householdId))
		.orderBy(asc(meal.created_at), asc(meal.id));
	const index: Index = {
		byExternal: new Map(),
		byName: new Map(),
		byUrl: new Map()
	};
	for (const m of meals) {
		if (m.external_id && !index.byExternal.has(m.external_id))
			index.byExternal.set(m.external_id, m);
		if (!index.byName.has(m.name_normalized)) index.byName.set(m.name_normalized, m);
	}
	const urls = await tx
		.select({ meal_id: mealUrl.meal_id, url_normalized: mealUrl.url_normalized })
		.from(mealUrl)
		.where(eq(mealUrl.household_id, householdId))
		.orderBy(asc(mealUrl.sort_order), asc(mealUrl.id));
	const urlsByMeal = new Map<string, string[]>();
	for (const u of urls)
		urlsByMeal.set(u.meal_id, [...(urlsByMeal.get(u.meal_id) ?? []), u.url_normalized]);
	for (const m of meals) {
		for (const u of urlsByMeal.get(m.id) ?? []) if (!index.byUrl.has(u)) index.byUrl.set(u, m);
	}
	return index;
}

/** Dedupe key order: external id, else normalized name, else any normalized URL. */
function findMatch<T>(
	row: AgentMeal,
	byExternal: Map<string, T>,
	byName: Map<string, T>,
	byUrl: Map<string, T>
): T | undefined {
	if (row.external_id) {
		const hit = byExternal.get(row.external_id);
		if (hit !== undefined) return hit;
	}
	const hit = byName.get(normalizeName(row.name));
	if (hit !== undefined) return hit;
	for (const url of row.urls) {
		const byUrlHit = byUrl.get(normalizeUrl(url));
		if (byUrlHit !== undefined) return byUrlHit;
	}
	return undefined;
}

function conflictsOf(row: AgentMeal, existing: ExistingMeal): string[] {
	const out: string[] = [];
	if (normalizeName(row.name) !== existing.name_normalized) out.push('name');
	for (const field of FIELDS) {
		const incoming = row[field];
		const current = existing[field];
		if (!isBlank(incoming) && !isBlank(current) && incoming !== current) out.push(field);
	}
	if (row.external_id && existing.external_id && row.external_id !== existing.external_id) {
		out.push('external_id');
	}
	return out;
}

type AgentPlan = {
	rows: MealRowReport[];
	newTags: string[];
};

async function planAgent(
	tx: Tx,
	householdId: string,
	parsed: ParsedAgent,
	mode: ImportMode,
	index: Index
): Promise<AgentPlan> {
	const fileExternal = new Map<string, number>();
	const fileName = new Map<string, number>();
	const fileUrl = new Map<string, number>();
	const newTags = new Map<string, string>();

	const rows: MealRowReport[] = [];
	for (const [i, row] of parsed.meals.entries()) {
		rows.push(await planRow(i, row));
	}
	return { rows, newTags: [...newTags.values()] };

	async function planRow(i: number, row: AgentMeal | null): Promise<MealRowReport> {
		const name = parsed.names[i];
		if (!row) {
			return { index: i, name, status: 'error', action: 'none', match: null, conflicts: [] };
		}
		// A row that repeats an earlier row of the same file is skipped in every mode.
		const earlier = findMatch(row, fileExternal, fileName, fileUrl);
		if (row.external_id && !fileExternal.has(row.external_id)) fileExternal.set(row.external_id, i);
		if (!fileName.has(normalizeName(row.name))) fileName.set(normalizeName(row.name), i);
		for (const url of row.urls)
			if (!fileUrl.has(normalizeUrl(url))) fileUrl.set(normalizeUrl(url), i);
		if (earlier !== undefined) {
			return {
				index: i,
				name,
				status: 'duplicate',
				action: 'skip',
				match: { kind: 'file', index: earlier },
				conflicts: []
			};
		}

		const existing = findMatch(row, index.byExternal, index.byName, index.byUrl);
		const action: RowAction = existing ? mode : 'create';
		if (action !== 'skip') {
			for (const ref of row.tags) {
				const tagName = cleanName(tagRefName(ref));
				const key = normalizeName(tagName);
				if (!newTags.has(key) && !(await resolveTag(tx, householdId, tagName))) {
					newTags.set(key, tagName);
				}
			}
		}
		if (!existing) {
			return { index: i, name, status: 'new', action, match: null, conflicts: [] };
		}
		const conflicts = conflictsOf(row, existing);
		return {
			index: i,
			name,
			status: conflicts.length > 0 ? 'conflict' : 'duplicate',
			action,
			match: { kind: 'existing', id: existing.id, name: existing.name },
			conflicts
		};
	}
}

async function createFromRow(tx: Tx, householdId: string, row: AgentMeal) {
	const [created] = await tx
		.insert(meal)
		.values({ household_id: householdId, ...mealValues(row), external_id: row.external_id ?? null })
		.returning({ id: meal.id });
	await insertUrls(tx, householdId, created.id, distinctUrls(row.urls));
	await linkTags(tx, householdId, created.id, await ensureTags(tx, householdId, row.tags));
}

const mealIn = (householdId: string, id: string) =>
	and(eq(meal.id, id), eq(meal.household_id, householdId));

/** Fills blank fields only, adds missing URLs and tags; never overwrites a non-empty value. */
async function mergeIntoMeal(tx: Tx, householdId: string, id: string, row: AgentMeal) {
	const [current] = await tx.select().from(meal).where(mealIn(householdId, id));
	if (!current) return;
	const patch: Partial<typeof meal.$inferInsert> = {};
	for (const field of FIELDS) {
		if (isBlank(current[field]) && !isBlank(row[field])) {
			(patch as Record<string, unknown>)[field] = row[field];
		}
	}
	if (!current.external_id && row.external_id) patch.external_id = row.external_id;
	if (Object.keys(patch).length > 0)
		await tx.update(meal).set(patch).where(mealIn(householdId, id));

	const existingUrls = await tx
		.select({ url_normalized: mealUrl.url_normalized, sort_order: mealUrl.sort_order })
		.from(mealUrl)
		.where(and(eq(mealUrl.meal_id, id), eq(mealUrl.household_id, householdId)));
	const known = new Set(existingUrls.map((u) => u.url_normalized));
	const start = existingUrls.reduce((max, u) => Math.max(max, u.sort_order + 1), 0);
	await insertUrls(
		tx,
		householdId,
		id,
		distinctUrls(row.urls).filter((url) => !known.has(normalizeUrl(url))),
		start
	);
	await linkTags(tx, householdId, id, await ensureTags(tx, householdId, row.tags));
}

/** Replaces name, fields, URLs and tags with the file's; keeps liked, archive state and history. */
async function overwriteMeal(tx: Tx, householdId: string, id: string, row: AgentMeal) {
	await tx
		.update(meal)
		.set({ ...mealValues(row), ...(row.external_id ? { external_id: row.external_id } : {}) })
		.where(mealIn(householdId, id));
	await tx
		.delete(mealUrl)
		.where(and(eq(mealUrl.meal_id, id), eq(mealUrl.household_id, householdId)));
	await insertUrls(tx, householdId, id, distinctUrls(row.urls));
	await tx
		.delete(mealTag)
		.where(and(eq(mealTag.meal_id, id), eq(mealTag.household_id, householdId)));
	await linkTags(tx, householdId, id, await ensureTags(tx, householdId, row.tags));
}

async function applyAgent(tx: Tx, householdId: string, parsed: ParsedAgent, plan: AgentPlan) {
	const result = { created: 0, updated: 0, skipped: 0 };
	for (const report of plan.rows) {
		const row = parsed.meals[report.index];
		if (!row) continue;
		const targetId = report.match?.kind === 'existing' ? report.match.id : null;
		if (report.action === 'create') {
			await createFromRow(tx, householdId, row);
			result.created++;
		} else if (report.action === 'merge' && targetId) {
			await mergeIntoMeal(tx, householdId, targetId, row);
			result.updated++;
		} else if (report.action === 'overwrite' && targetId) {
			await overwriteMeal(tx, householdId, targetId, row);
			result.updated++;
		} else {
			result.skipped++;
		}
	}
	return result;
}

// ---------- backup format: restore into an empty household ----------

async function householdHasMeals(tx: Tx, householdId: string): Promise<boolean> {
	const [row] = await tx
		.select({ n: count() })
		.from(meal)
		.where(eq(meal.household_id, householdId));
	return (row?.n ?? 0) > 0;
}

function backupCounts(file: BackupFile) {
	return {
		categories: file.categories.length,
		tags: file.tags.length,
		aliases: file.tags.reduce((n, t) => n + t.aliases.length, 0),
		requests: file.requests.length,
		planned_items: file.planned_items.length
	};
}

/**
 * Restores a backup: ignores the file's ids and household, creates new ids and remaps every
 * reference. Requester and cook are not in the file and stay NULL. Tags and categories whose
 * name already exists in the household are reused.
 */
async function applyBackup(tx: Tx, householdId: string, file: BackupFile) {
	const categoryIds = new Map<string, string>();
	for (const c of file.categories) {
		categoryIds.set(c.id, await ensureCategory(tx, householdId, c.name));
	}

	const tagIds = new Map<string, string>();
	for (const t of file.tags) {
		const id = await ensureTag(tx, householdId, t.name);
		if (t.category_id) {
			await tx
				.update(tag)
				.set({ category_id: categoryIds.get(t.category_id) })
				.where(and(eq(tag.id, id), eq(tag.household_id, householdId)));
		}
		tagIds.set(t.id, id);
	}
	for (const t of file.tags) {
		for (const alias of t.aliases) {
			const trimmed = cleanName(alias);
			if (await resolveTag(tx, householdId, trimmed)) continue;
			await tx
				.insert(tagAlias)
				.values({
					household_id: householdId,
					tag_id: tagIds.get(t.id)!,
					name: trimmed,
					normalized: normalizeName(trimmed)
				})
				.onConflictDoNothing();
		}
	}

	const mealIds = new Map<string, string>();
	for (const m of file.meals) {
		const [created] = await tx
			.insert(meal)
			.values({
				household_id: householdId,
				...mealValues(m),
				external_id: m.external_id ?? null,
				liked: m.liked,
				archived_at: m.archived_at ? new Date(m.archived_at) : null,
				...(m.created_at ? { created_at: new Date(m.created_at) } : {})
			})
			.returning({ id: meal.id });
		mealIds.set(m.id, created.id);
		await insertUrls(tx, householdId, created.id, distinctUrls(m.urls));
		await linkTags(
			tx,
			householdId,
			created.id,
			m.tag_ids.map((id) => tagIds.get(id)!)
		);
	}

	for (const batch of chunked(file.requests)) {
		if (batch.length === 0) continue;
		await tx.insert(requestedMeal).values(
			batch.map((r) => ({
				household_id: householdId,
				meal_id: mealIds.get(r.meal_id)!,
				requested_by: null,
				note: r.note ?? null,
				requested_at: new Date(r.requested_at)
			}))
		);
	}
	for (const batch of chunked(file.planned_items)) {
		if (batch.length === 0) continue;
		await tx.insert(plannedItem).values(
			batch.map((p) => ({
				household_id: householdId,
				date: p.date,
				slot: p.slot,
				meal_id: mealIds.get(p.meal_id)!,
				sort_order: p.sort_order,
				note: p.note ?? null,
				cook_user_id: null
			}))
		);
	}
	return { created: file.meals.length, updated: 0, skipped: 0 };
}

// ---------- entry point ----------

function emptyReport(mode: ImportMode, dryRun: boolean): ImportReport {
	return {
		ok: false,
		kind: null,
		mode,
		dryRun,
		applied: false,
		error: null,
		errors: [],
		rows: [],
		counts: { new: 0, duplicate: 0, conflict: 0, error: 0 },
		newTags: [],
		backup: null,
		result: null
	};
}

/** A report for a request refused before the file is read (e.g. over the size limit). */
export function refusedImport(error: string, mode: ImportMode, dryRun: boolean): ImportReport {
	return { ...emptyReport(mode, dryRun), error };
}

function countRows(rows: MealRowReport[]): Record<RowStatus, number> {
	const counts = { new: 0, duplicate: 0, conflict: 0, error: 0 };
	for (const row of rows) counts[row.status]++;
	return counts;
}

/**
 * Validates a file and either previews it (dryRun) or applies it in one transaction. Nothing is
 * written when the file is refused, has any error, or dryRun is set.
 */
export async function runImport(
	db: Db,
	householdId: string,
	input: string | Uint8Array,
	{ mode = 'skip', dryRun = true }: { mode?: ImportMode; dryRun?: boolean } = {}
): Promise<ImportReport> {
	const report = emptyReport(mode, dryRun);
	const parsed = parseImport(input);
	if (!parsed.ok) return { ...report, error: parsed.error };
	report.kind = parsed.kind;
	report.errors = parsed.errors;

	return db.transaction(async (tx) => {
		// One import per household at a time: a concurrent import waits, then plans against the
		// rows the first one wrote (no duplicate meals from a double submit).
		await lockImport(tx, householdId);
		// Before any row lock: the import creates tags and categories and updates meals, and saveMeal
		// does the same under this lock.
		await lockTags(tx, householdId);
		if (parsed.kind === 'meals') {
			const plan = await planAgent(tx, householdId, parsed, mode, await loadIndex(tx, householdId));
			report.rows = plan.rows;
			report.counts = countRows(plan.rows);
			report.newTags = plan.newTags;
			report.ok = report.errors.length === 0;
			if (report.ok && !dryRun) {
				report.result = await applyAgent(tx, householdId, parsed, plan);
				report.applied = true;
			}
			return report;
		}

		await lockPlan(tx, householdId); // the restore writes planned_item
		report.rows = parsed.names.map((name, index) => {
			const bad = parsed.errors.some((err) => err.section === 'meals' && err.index === index);
			return {
				index,
				name,
				status: bad ? 'error' : 'new',
				action: bad ? 'none' : 'create',
				match: null,
				conflicts: []
			};
		});
		report.counts = countRows(report.rows);
		if (await householdHasMeals(tx, householdId)) {
			return { ...report, error: e.notEmpty, ok: false };
		}
		if (!parsed.file) return report;
		report.backup = backupCounts(parsed.file);
		report.newTags = [];
		for (const t of parsed.file.tags) {
			if (!(await resolveTag(tx, householdId, t.name))) report.newTags.push(t.name);
		}
		report.ok = true;
		if (!dryRun) {
			report.result = await applyBackup(tx, householdId, parsed.file);
			report.applied = true;
		}
		return report;
	});
}
