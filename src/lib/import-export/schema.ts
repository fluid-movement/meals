// The import/export file format, version 1. This zod schema is the source of truth;
// static/meal-inspo.schema.json is generated from it (`pnpm schema:generate`) and a test keeps the
// two equal. Meal fields reuse the shared meal schema, so URLs accept only http and https.
//
// Two kinds share the envelope {format: 'meal-inspo', version: 1}:
// - "meals" (the default when `kind` is missing): a list of meals for agents and hand editing.
//   No server ids; tags are names or {name, category}.
// - "backup": the full household export. Rows reference each other by ids local to the file;
//   on restore every id is replaced by a new one.
import { z } from 'zod';
import { isIsoDate } from '#lib/date.ts';
import { de, t } from '#lib/i18n/de.ts';
import {
	fileMealSchema,
	hasNoNul,
	isUsableName,
	MEAL_LIMITS,
	optionalText,
	storedMealSchema,
	TAG_NAME_MAX
} from '#lib/meal-schema.ts';
import { notesFromMarkdown, notesSchema } from '#lib/notes.ts';
import { SLOTS } from '#lib/plan-view.ts';

export const FORMAT = 'meal-inspo';
export const VERSION = 1;
/** Request body cap for an import, in bytes. */
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const MAX_MEALS = 2000;
export const MAX_TAGS_PER_MEAL = 100;

const e = de.data.errors;

/** The envelope, with the messages for a file that is something else. */
const envelope = {
	format: z.literal(FORMAT, e.wrongFormat),
	version: z.literal(VERSION, e.version)
};
/** A section of the file: a list. */
const section = <T extends z.ZodType>(field: string, row: T) =>
	z.array(row, t('data.errors.structure', { field }));

/** A string Postgres can store. */
const storable = z.string().refine(hasNoNul);
const name = z.string().trim().min(1).refine(hasNoNul);
/** Names of a backup that are looked up folded: tags, categories and cookbook titles. */
const usableName = name.refine(isUsableName);
/** Tag and category names of a meals file. */
const tagName = usableName.max(TAG_NAME_MAX, t('data.errors.nameTooLong', { max: TAG_NAME_MAX }));
const localId = z.string().min(1);
/** UTC timestamps as written by Date.toISOString(); offsets are accepted too. */
const timestamp = z.iso.datetime({ offset: true });

export const tagRefSchema = z.union([
	tagName,
	z.object({ name: tagName, category: tagName.nullish() }).meta({
		description: 'A tag with an optional category; both are matched by name (aliases included).'
	})
]);

const externalId = name.optional().meta({
	description:
		'Stable id from the source. A meal is the same as a stored one if this id or else the name matches.'
});

export const agentMealSchema = fileMealSchema.extend({
	// Same URL rules; the default only makes the field optional in the published JSON Schema.
	urls: fileMealSchema.shape.urls.default([]),
	notes: optionalText(de.meals.fields.notes, MEAL_LIMITS.notes)
		.transform((text) => (text === undefined ? undefined : notesFromMarkdown(text)))
		.optional()
		.meta({ description: 'Plain text or markdown.' }),
	external_id: externalId,
	tags: z
		.array(tagRefSchema)
		.max(MAX_TAGS_PER_MEAL, t('data.errors.tooManyTags', { max: MAX_TAGS_PER_MEAL }))
		.default([])
});

export const agentFileSchema = z.object({
	...envelope,
	kind: z.literal('meals').optional(),
	meals: section('meals', agentMealSchema).max(
		MAX_MEALS,
		t('data.errors.tooManyMeals', { max: MAX_MEALS })
	)
});

// A backup has no limit for lengths and counts: whatever the app exports can be restored.

/** Meals name their cookbook by its title. */
export const backupBookSchema = z.object({ title: usableName, author: storable.nullish() });

export const backupCategorySchema = z.object({ id: localId, name: usableName });

export const backupTagSchema = z.object({
	id: localId,
	name: usableName,
	category_id: localId.nullish(),
	aliases: z.array(usableName).default([])
});

export const backupMealSchema = storedMealSchema.extend({
	urls: storedMealSchema.shape.urls.default([]),
	notes: notesSchema(Infinity).optional(),
	external_id: externalId,
	id: localId,
	tag_ids: z.array(localId).default([]),
	liked: z.boolean().default(false),
	archived_at: timestamp.nullish(),
	created_at: timestamp.optional()
});

export const backupRequestSchema = z.object({
	meal_id: localId,
	note: storable.nullish(),
	requested_at: timestamp
});

export const backupPlannedItemSchema = z.object({
	date: z.iso.date().refine(isIsoDate),
	slot: z.enum(SLOTS),
	meal_id: localId,
	sort_order: z.number().int().min(0).default(0),
	note: storable.nullish()
});

const backupFields = z.object({
	...envelope,
	kind: z.literal('backup'),
	exported_at: timestamp.optional(),
	books: section('books', backupBookSchema).default([]),
	categories: section('categories', backupCategorySchema).default([]),
	tags: section('tags', backupTagSchema).default([]),
	meals: section('meals', backupMealSchema),
	requests: section('requests', backupRequestSchema).default([]),
	planned_items: section('planned_items', backupPlannedItemSchema).default([])
});

/** Unique ids per section, unique external ids, one wish per meal; every reference has its row. */
function checkReferences(file: z.output<typeof backupFields>, ctx: z.RefinementCtx) {
	type Section = 'categories' | 'tags' | 'meals' | 'requests' | 'planned_items';
	const add = (section: Section, index: number, field: string, message: string) =>
		ctx.addIssue({ code: 'custom', path: [section, index, field], message });
	const unique = (
		section: Section,
		field: string,
		values: (string | undefined)[],
		message: (id: string) => string
	) => {
		const seen = new Set<string>();
		values.forEach((value, index) => {
			if (value === undefined) return;
			if (seen.has(value)) add(section, index, field, message(value));
			seen.add(value);
		});
		return seen;
	};
	const ids = (section: 'categories' | 'tags' | 'meals') =>
		unique(
			section,
			'id',
			file[section].map((row) => row.id),
			(id) => t('data.errors.duplicateId', { id })
		);
	const [categories, tags, meals] = [ids('categories'), ids('tags'), ids('meals')];
	const known = (in_: Set<string>, section: Section, index: number, field: string, id: string) => {
		if (!in_.has(id)) add(section, index, field, t('data.errors.unknownRef', { path: field, id }));
	};

	file.tags.forEach((row, i) => {
		if (row.category_id) known(categories, 'tags', i, 'category_id', row.category_id);
	});
	file.meals.forEach((row, i) => {
		for (const id of row.tag_ids) known(tags, 'meals', i, 'tag_ids', id);
	});
	unique(
		'meals',
		'external_id',
		file.meals.map((row) => row.external_id),
		(id) => t('data.errors.duplicateExternalId', { id })
	);
	file.requests.forEach((row, i) => known(meals, 'requests', i, 'meal_id', row.meal_id));
	unique(
		'requests',
		'meal_id',
		file.requests.map((row) => row.meal_id),
		() => e.duplicateRequest
	);
	file.planned_items.forEach((row, i) => known(meals, 'planned_items', i, 'meal_id', row.meal_id));
}

export const backupFileSchema = backupFields.superRefine(checkReferences);

/** Either kind, told apart by `kind` ("meals" or missing vs "backup"). */
export const importFileSchema = z
	.discriminatedUnion('kind', [backupFileSchema, agentFileSchema], {
		error: (issue) => (issue.code === 'invalid_union' ? e.kind : e.wrongFormat)
	})
	.meta({
		title: 'meal-inspo import/export file',
		description:
			'Version 1. kind "meals" (or no kind): meals for agents and hand editing. kind "backup": full household backup with file-local ids.'
	});

export type TagRef = z.output<typeof tagRefSchema>;
export type AgentMeal = z.output<typeof agentMealSchema>;
export type AgentFile = z.output<typeof agentFileSchema>;
/** An exported meals file: the notes are text, as in the file. */
export type ExportedMeals = Omit<AgentFile, 'meals'> & {
	meals: (Omit<AgentMeal, 'notes'> & { notes?: string })[];
};
export type BackupMeal = z.output<typeof backupMealSchema>;
export type BackupFile = z.output<typeof backupFileSchema>;
export type ImportFile = z.output<typeof importFileSchema>;

/** The JSON Schema of an import file, as checked in at static/meal-inspo.schema.json. */
export function importFileJsonSchema() {
	return z.toJSONSchema(importFileSchema, { io: 'input', target: 'draft-2020-12' });
}
