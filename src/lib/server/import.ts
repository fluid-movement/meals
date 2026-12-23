// Import of meal-inspo JSON files (see #lib/import-export/schema.ts). The published schema checks
// the whole file once; then everything is written in one householdWrite, through the functions the
// forms use. A dry run is the same run, rolled back. A file with any error writes nothing.
import { and, asc, eq, inArray } from 'drizzle-orm';
import type { z } from 'zod';
import { de, t } from '#lib/i18n/de.ts';
import {
	importFileSchema,
	MAX_IMPORT_BYTES,
	type AgentFile,
	type AgentMeal,
	type BackupFile,
	type ImportFile
} from '#lib/import-export/schema.ts';
import { MEAL_FIELDS, type MealInput } from '#lib/meal-schema.ts';
import { sameNotes } from '#lib/notes.ts';
import { normalizeName, normalizeUrl } from '#lib/normalize.ts';
import { createBook, loadBookMap, updateBook } from './books';
import type { Db } from './db/index';
import { meal, mealUrl, plannedItem, requestedMeal } from './db/schema';
import { householdWrite, type ReadDb } from './db/write';
import {
	bestMatchFirst,
	createMeal,
	findSameName,
	getMeal,
	updateMeal,
	type Meal,
	type MealWithUrls
} from './meals';
import {
	addTagAlias,
	createCategory,
	createTag,
	getMealTags,
	loadTagMap,
	setMealTags,
	updateTag
} from './tags';

const e = de.data.errors;

export const importModes = ['skip', 'merge', 'overwrite'] as const;
export type ImportMode = (typeof importModes)[number];

export function isImportMode(value: unknown): value is ImportMode {
	return typeof value === 'string' && (importModes as readonly string[]).includes(value);
}

const sections = ['meals', 'books', 'categories', 'tags', 'requests', 'planned_items'] as const;
export type ImportSection = (typeof sections)[number];
export type ImportKind = 'meals' | 'backup';
export type RowStatus = 'new' | 'duplicate' | 'conflict';
export type RowAction = 'create' | 'skip' | 'merge' | 'overwrite';

export type RowError = {
	section: ImportSection;
	/** 0-based index in the section's array. */
	index: number;
	label: string | null;
	messages: string[];
};

export type MealRowReport = {
	index: number;
	name: string;
	status: RowStatus;
	/** What the import does with this row in the chosen mode. */
	action: RowAction;
	match:
		| { kind: 'existing'; id: string; name: string; archived: boolean }
		/** Another meal with the same link: never written. */
		| { kind: 'link'; id: string; name: string; archived: boolean }
		/** Another row of the file. */
		| { kind: 'file'; index: number }
		| null;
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
	/** Why the whole file is refused (German). */
	error: string | null;
	errors: RowError[];
	/** One per meal of the file; empty when the file is refused or has errors. */
	rows: MealRowReport[];
	counts: Record<RowStatus, number>;
	/** Tags that the import created (a dry run: would create). */
	newTags: string[];
	/** Cookbooks that the import created, by title. */
	newBooks: string[];
	backup: {
		books: number;
		categories: number;
		tags: number;
		aliases: number;
		requests: number;
		planned_items: number;
	} | null;
	result: { created: number; updated: number; skipped: number } | null;
};

// ---------- parse ----------

/** Marks issues without a German message of their own, so they get the generic one. */
const NO_MESSAGE = '\u0000';

function labelOf(row: unknown): string | null {
	if (!row || typeof row !== 'object') return null;
	// A cookbook has a title.
	const label = 'name' in row ? row.name : 'title' in row ? row.title : null;
	return typeof label === 'string' ? label.trim() || null : null;
}

/** The German sentence of an issue; `path` is where it is, within its row or the file. */
function messageOf(issue: z.core.$ZodIssue, path: PropertyKey[]): string {
	if (issue.message !== NO_MESSAGE) return issue.message;
	return path.length > 0 ? t('data.errors.invalidValue', { path: path.join('.') }) : e.invalidRow;
}

/** The issues of a file by row, or the first one that concerns the file as a whole. */
function describeIssues(data: unknown, issues: z.core.$ZodIssue[]) {
	const rows = new Map<string, RowError>();
	for (const issue of issues) {
		const section = sections.find((name) => name === issue.path[0]);
		const index = issue.path[1];
		if (!section || typeof index !== 'number') {
			return { error: messageOf(issue, issue.path), errors: [] };
		}
		const key = `${section} ${index}`;
		const row = rows.get(key) ?? {
			section,
			index,
			label: labelOf((data as Record<string, unknown[]>)[section][index]),
			messages: []
		};
		row.messages.push(messageOf(issue, issue.path.slice(2)));
		rows.set(key, row);
	}
	return { error: null, errors: [...rows.values()] };
}

type Parsed =
	| { file: ImportFile }
	| { file: null; kind: ImportKind | null; error: string | null; errors: RowError[] };

function parseImport(input: string | Uint8Array): Parsed {
	const refused = (error: string) => ({ file: null, kind: null, error, errors: [] });
	const bytes = typeof input === 'string' ? Buffer.byteLength(input) : input.byteLength;
	if (bytes > MAX_IMPORT_BYTES) return refused(e.tooLarge);
	let data: unknown;
	try {
		data = JSON.parse(typeof input === 'string' ? input : new TextDecoder().decode(input));
	} catch {
		return refused(e.invalidJson);
	}
	const parsed = importFileSchema.safeParse(data, { error: () => NO_MESSAGE });
	if (parsed.success) return { file: parsed.data };
	const { error, errors } = describeIssues(data, parsed.error.issues);
	if (error !== null) return refused(error);
	const kind = (data as { kind?: ImportKind }).kind ?? 'meals';
	return { file: null, kind, error, errors };
}

// ---------- both kinds ----------

/** What the two kinds report after they have written. */
type Written = Pick<ImportReport, 'rows' | 'newTags' | 'newBooks' | 'backup'>;

/** The household's tags by folded name and alias, and a way to add one; new names are collected. */
async function openTags(tx: Db, householdId: string, newTags: string[]) {
	const known = await loadTagMap(tx, householdId);
	return {
		known,
		async create(name: string, categoryId: string | null) {
			const tag = await createTag(tx, householdId, name, categoryId);
			if (!tag) throw new Error('import: the schema let an unusable tag name through');
			known.set(tag.normalized, tag);
			newTags.push(tag.name);
			return tag;
		}
	};
}

/**
 * The household's cookbooks by folded title, and a way to find or add one; new titles are collected.
 * A cookbook that exists keeps its title and gets the author, if one is given.
 */
async function openBooks(tx: Db, householdId: string, newBooks: string[]) {
	const known = await loadBookMap(tx, householdId);
	return {
		known,
		async idOf(title: string, author: string | null = null): Promise<string> {
			const found = known.get(normalizeName(title));
			if (found && !author) return found.id;
			const result = found
				? await updateBook(tx, householdId, found.id, { title: found.title, author })
				: await createBook(tx, householdId, { title, author });
			if (!result.ok) throw new Error('import: the schema let an unusable book title through');
			known.set(result.book.title_normalized, result.book);
			if (!found) newBooks.push(result.book.title);
			return result.book.id;
		}
	};
}

async function categoryId(tx: Db, householdId: string, name: string): Promise<string> {
	const category = await createCategory(tx, householdId, name);
	if (!category) throw new Error('import: the schema let an unusable category name through');
	return category.id;
}

// ---------- meals file ----------

const isBlank = (value: unknown) => value === null || value === undefined || value === '';

/** `bookId` is the stored cookbook that the row names, if there is one. */
function conflictsOf(row: AgentMeal, stored: Meal, bookId: string | undefined): string[] {
	const fields = [...MEAL_FIELDS, 'external_id'] as const;
	const isSame = (field: (typeof fields)[number]) =>
		field === 'notes' ? sameNotes(row.notes!, stored.notes!) : row[field] === stored[field];
	const differing: string[] = fields.filter(
		(field) => !isBlank(row[field]) && !isBlank(stored[field]) && !isSame(field)
	);
	if (row.book_title && stored.book_id && stored.book_id !== bookId) {
		differing.unshift('book_title');
	}
	return normalizeName(row.name) === stored.name_normalized ? differing : ['name', ...differing];
}

/** The stored meal with its gaps filled from the row, and the row's new links at the end. */
function merged(stored: MealWithUrls, row: MealInput): MealInput {
	const urls = stored.urls.map((u) => u.url);
	const known = new Set(urls.map(normalizeUrl));
	for (const url of row.urls) {
		if (known.has(normalizeUrl(url))) continue;
		known.add(normalizeUrl(url));
		urls.push(url);
	}
	const fields = MEAL_FIELDS.map((field) => [
		field,
		isBlank(stored[field]) ? row[field] : stored[field]
	]);
	return {
		...(Object.fromEntries(fields) as Partial<MealInput>),
		name: stored.name,
		book_id: stored.book_id ?? row.book_id,
		urls
	};
}

/**
 * Decides per row and writes it. The order matters: rows whose import ID is stored come first, then
 * the others, so a stored meal is changed by one row at most (see the comments inside).
 */
async function importMeals(
	tx: Db,
	householdId: string,
	{ meals: rows }: AgentFile,
	mode: ImportMode
): Promise<Written> {
	const newTags: string[] = [];
	const newBooks: string[] = [];
	const tags = await openTags(tx, householdId, newTags);
	const books = await openBooks(tx, householdId, newBooks);

	const ids = rows.flatMap((row) => row.external_id ?? []);
	const withId = await tx
		.select()
		.from(meal)
		.where(and(eq(meal.household_id, householdId), inArray(meal.external_id, ids)));
	const storedById = new Map(withId.map((m) => [m.external_id, m]));
	const storedByName = new Map<string, Meal>();
	const names = rows.map((row) => row.name);
	for (const m of await findSameName(tx, householdId, names)) {
		if (!storedByName.has(m.name_normalized)) storedByName.set(m.name_normalized, m);
	}
	const storedByLink = new Map<string, Pick<Meal, 'id' | 'name' | 'archived_at'>>();
	const links = await tx
		.select({
			id: meal.id,
			name: meal.name,
			archived_at: meal.archived_at,
			url: mealUrl.url_normalized
		})
		.from(mealUrl)
		.innerJoin(meal, eq(meal.id, mealUrl.meal_id))
		.where(eq(mealUrl.household_id, householdId))
		.orderBy(...bestMatchFirst, asc(mealUrl.id));
	for (const link of links) if (!storedByLink.has(link.url)) storedByLink.set(link.url, link);

	const byStoredId = (row: AgentMeal) =>
		row.external_id === undefined ? undefined : storedById.get(row.external_id);
	/** The row that used an ID or a name, or claimed a stored meal; skipped rows use nothing. */
	const usedIds = new Map<string | undefined, number>();
	const usedNames = new Map<string, number>();
	const claimed = new Map<string, number>();

	async function handle(index: number): Promise<MealRowReport> {
		const row = rows[index];
		const name = normalizeName(row.name);
		const sameId = byStoredId(row);
		const stored = sameId ?? storedByName.get(name);
		const report = { index, name: row.name, conflicts: [] };

		const repeats =
			usedIds.get(row.external_id) ??
			// Two rows with one name and the IDs of two stored meals are both written.
			(sameId ? undefined : usedNames.get(name)) ??
			(stored && claimed.get(stored.id));
		if (repeats !== undefined) {
			const match = { kind: 'file' as const, index: repeats };
			return { ...report, status: 'duplicate', action: 'skip', match };
		}

		const matchOf = <K extends string>(kind: K, m: Pick<Meal, 'id' | 'name' | 'archived_at'>) => ({
			kind,
			id: m.id,
			name: m.name,
			archived: m.archived_at !== null
		});
		if (!stored) {
			const link = row.urls.map((url) => storedByLink.get(normalizeUrl(url))).find(Boolean);
			if (link) {
				return { ...report, status: 'conflict', action: 'skip', match: matchOf('link', link) };
			}
		}

		if (row.external_id !== undefined) usedIds.set(row.external_id, index);
		if (!usedNames.has(name)) usedNames.set(name, index);
		if (!stored) {
			const input = await withBook(row);
			const id = await createMeal(tx, householdId, input, { external_id: row.external_id });
			await setMealTags(tx, householdId, id, await tagIdsOf(row));
			return { ...report, status: 'new', action: 'create', match: null };
		}

		claimed.set(stored.id, index);
		// Before the row may add its book.
		const conflicts = conflictsOf(
			row,
			stored,
			row.book_title && books.known.get(normalizeName(row.book_title))?.id
		);
		if (mode === 'overwrite') {
			await updateMeal(tx, householdId, stored.id, await withBook(row), row.external_id);
			await setMealTags(tx, householdId, stored.id, await tagIdsOf(row));
		} else if (mode === 'merge') {
			const current = await getMeal(tx, householdId, stored.id);
			if (!current) throw new Error('import: a matched meal is gone');
			const externalId = current.external_id ? undefined : row.external_id;
			// A page belongs to its book: that of another one fills no gap.
			const added = conflicts.includes('book_title') ? { ...row, book_page: undefined } : row;
			const input = merged(current, current.book_id ? added : await withBook(added));
			await updateMeal(tx, householdId, stored.id, input, externalId);
			const kept = (await getMealTags(tx, householdId, stored.id)).map((tag) => tag.id);
			const newIds = (await tagIdsOf(row)).filter((id) => !kept.includes(id));
			if (newIds.length > 0) await setMealTags(tx, householdId, stored.id, [...kept, ...newIds]);
		}
		const status = conflicts.length > 0 ? 'conflict' : 'duplicate';
		return { ...report, status, action: mode, match: matchOf('existing', stored), conflicts };
	}

	/** The row as a meal to store, with its cookbook found or added. */
	async function withBook(row: AgentMeal): Promise<MealInput> {
		return { ...row, book_id: row.book_title && (await books.idOf(row.book_title)) };
	}

	/** A tag that exists keeps its category, whatever the file says. */
	async function tagIdsOf(row: AgentMeal): Promise<string[]> {
		const out: string[] = [];
		for (const ref of row.tags) {
			const { name, category } = typeof ref === 'string' ? { name: ref, category: null } : ref;
			const tag =
				tags.known.get(normalizeName(name)) ??
				(await tags.create(name, category ? await categoryId(tx, householdId, category) : null));
			out.push(tag.id);
		}
		return out;
	}

	const all = rows.map((_, index) => index);
	const order = [
		...all.filter((index) => byStoredId(rows[index])),
		...all.filter((index) => !byStoredId(rows[index]))
	];
	const reports: MealRowReport[] = [];
	for (const index of order) reports[index] = await handle(index);
	return { rows: reports, newTags, newBooks, backup: null };
}

// ---------- backup file ----------

/** Inserts in chunks so large files stay below Postgres' bound-parameter limit (65535). */
function chunked<T>(rows: T[], size = 500): T[][] {
	const out: T[][] = [];
	for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
	return out;
}

/**
 * Restores a backup with new ids. Its meals are never matched: every row is created. Tags and
 * categories whose name exists are reused, and a reused tag gets the category of the backup. The
 * same goes for cookbooks and their author.
 * Who wished and who cooks is not in the file and stays NULL.
 */
async function importBackup(tx: Db, householdId: string, file: BackupFile): Promise<Written> {
	const newTags: string[] = [];
	const newBooks: string[] = [];
	const books = await openBooks(tx, householdId, newBooks);
	for (const row of file.books) await books.idOf(row.title, row.author);
	const tags = await openTags(tx, householdId, newTags);
	const categoryIds = new Map<string, string>();
	for (const c of file.categories) {
		categoryIds.set(c.id, await categoryId(tx, householdId, c.name));
	}

	const tagIds = new Map<string, string>();
	for (const row of file.tags) {
		const category = row.category_id ? categoryIds.get(row.category_id)! : null;
		let tag = tags.known.get(normalizeName(row.name));
		if (!tag) tag = await tags.create(row.name, category);
		else if (category) {
			await updateTag(tx, householdId, tag.id, { name: tag.name, category_id: category });
		}
		tagIds.set(row.id, tag.id);
	}
	// After all tags: a name wins over an alias.
	for (const row of file.tags) {
		for (const alias of row.aliases) {
			await addTagAlias(tx, householdId, tagIds.get(row.id)!, alias);
		}
	}

	const mealIds = new Map<string, string>();
	for (const row of file.meals) {
		const input = { ...row, book_id: row.book_title && (await books.idOf(row.book_title)) };
		const id = await createMeal(tx, householdId, input, {
			external_id: row.external_id,
			liked: row.liked,
			archived_at: row.archived_at ? new Date(row.archived_at) : null,
			created_at: row.created_at ? new Date(row.created_at) : undefined
		});
		mealIds.set(row.id, id);
		await setMealTags(
			tx,
			householdId,
			id,
			row.tag_ids.map((tagId) => tagIds.get(tagId)!)
		);
	}

	// Inserted directly: the functions of the planner and the wishes refuse archived meals.
	for (const batch of chunked(file.requests)) {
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

	return {
		rows: file.meals.map(({ name }, index) => ({
			index,
			name,
			status: 'new',
			action: 'create',
			match: null,
			conflicts: []
		})),
		newTags,
		newBooks,
		backup: {
			books: file.books.length,
			categories: file.categories.length,
			tags: file.tags.length,
			aliases: file.tags.reduce((n, row) => n + row.aliases.length, 0),
			requests: file.requests.length,
			planned_items: file.planned_items.length
		}
	};
}

// ---------- entry point ----------

/** A report for a request refused before the file is read (e.g. over the size limit). */
export function refusedImport(error: string | null, mode: ImportMode, dryRun: boolean) {
	const report: ImportReport = {
		ok: false,
		kind: null,
		mode,
		dryRun,
		applied: false,
		error,
		errors: [],
		rows: [],
		counts: { new: 0, duplicate: 0, conflict: 0 },
		newTags: [],
		newBooks: [],
		backup: null,
		result: null
	};
	return report;
}

/** A value of the file that Postgres cannot store: bad data, a failed check, too long to index. */
function isRefusedValue(error: unknown): boolean {
	const cause = error instanceof Error ? error.cause : undefined;
	const code = cause && typeof cause === 'object' && 'code' in cause ? String(cause.code) : '';
	return /^22...$/.test(code) || code === '23514' || code === '54000';
}

/**
 * Checks a file and writes it in one transaction. A dry run (the default) does the same and rolls
 * back, so it fails exactly when the import would.
 */
export async function runImport(
	db: ReadDb,
	householdId: string,
	input: string | Uint8Array,
	{ mode = 'skip', dryRun = true }: { mode?: ImportMode; dryRun?: boolean } = {}
): Promise<ImportReport> {
	const refused = refusedImport(null, mode, dryRun);
	const parsed = parseImport(input);
	if (!parsed.file) {
		return { ...refused, kind: parsed.kind, error: parsed.error, errors: parsed.errors };
	}
	const { file } = parsed;
	refused.kind = file.kind ?? 'meals';

	async function write(tx: Db): Promise<ImportReport> {
		if (file.kind === 'backup') {
			const inHousehold = eq(meal.household_id, householdId);
			const [any] = await tx.select({ id: meal.id }).from(meal).where(inHousehold).limit(1);
			if (any) return { ...refused, error: e.notEmpty };
		}
		const written =
			file.kind === 'backup'
				? await importBackup(tx, householdId, file)
				: await importMeals(tx, householdId, file, mode);
		const { rows } = written;
		const status = (value: RowStatus) => rows.filter((row) => row.status === value).length;
		const created = rows.filter((row) => row.action === 'create').length;
		const skipped = rows.filter((row) => row.action === 'skip').length;
		return {
			...refused,
			...written,
			ok: true,
			applied: !dryRun,
			counts: { new: status('new'), duplicate: status('duplicate'), conflict: status('conflict') },
			result: { created, updated: rows.length - created - skipped, skipped }
		};
	}

	try {
		const { report } = await householdWrite(db, householdId, async (tx) => {
			const report = await write(tx);
			return { ok: !dryRun && report.ok, report };
		});
		return report;
	} catch (error) {
		// Caught out here, so that householdWrite has rolled everything back.
		if (isRefusedValue(error)) return { ...refused, error: e.unstorable };
		throw error;
	}
}
