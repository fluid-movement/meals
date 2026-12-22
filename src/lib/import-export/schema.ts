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
import { t } from '#lib/i18n/de.ts';
import { hasNoNul, mealSchema } from '#lib/meal-schema.ts';
import { slots } from '#lib/server/db/schema.ts';

export const FORMAT = 'meal-inspo';
export const VERSION = 1;
/** Request body cap for an import, in bytes. */
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const MAX_MEALS = 2000;
export const MAX_PLANNED_ITEMS = 20000;
export const MAX_TAGS_PER_MEAL = 100;
/** Distinct tag names in a file; also the number of tags of a backup. */
export const MAX_TAGS = 2000;
export const MAX_CATEGORIES = 500;
export const MAX_ALIASES_PER_TAG = 100;
export const MAX_REQUESTS = 2000;
export const MAX_TAG_NAME = 100;

/** A string Postgres can store. */
const storable = z.string().refine(hasNoNul);
const name = z.string().trim().min(1).refine(hasNoNul);
/** Tag and category names. */
const tagName = z
	.string()
	.trim()
	.min(1)
	.max(MAX_TAG_NAME, t('data.errors.nameTooLong', { max: MAX_TAG_NAME }))
	.refine(hasNoNul);
const localId = z.string().min(1);
/** UTC timestamps as written by Date.toISOString(); offsets are accepted too. */
const timestamp = z.iso.datetime({ offset: true });

export const tagRefSchema = z.union([
	tagName,
	z.object({ name: tagName, category: tagName.nullish() }).meta({
		description: 'A tag with an optional category; both are matched by name (aliases included).'
	})
]);

/** Fields every meal row has, in both kinds. */
const mealFields = mealSchema.extend({
	// Same URL rules; the default only makes the field optional in the published JSON Schema.
	urls: mealSchema.shape.urls.default([]),
	external_id: name
		.optional()
		.meta({ description: 'Stable id from the source; the first dedupe key on import.' })
});

export const agentMealSchema = mealFields.extend({
	tags: z.array(tagRefSchema).max(MAX_TAGS_PER_MEAL).default([])
});

export const agentFileSchema = z.object({
	format: z.literal(FORMAT),
	version: z.literal(VERSION),
	kind: z.literal('meals').optional(),
	meals: z.array(agentMealSchema).max(MAX_MEALS)
});

export const backupCategorySchema = z.object({ id: localId, name: tagName });

export const backupTagSchema = z.object({
	id: localId,
	name: tagName,
	category_id: localId.nullish(),
	aliases: z.array(tagName).max(MAX_ALIASES_PER_TAG).default([])
});

export const backupMealSchema = mealFields.extend({
	id: localId,
	tag_ids: z.array(localId).max(MAX_TAGS_PER_MEAL).default([]),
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
	slot: z.enum(slots),
	meal_id: localId,
	sort_order: z.number().int().min(0).default(0),
	note: storable.nullish()
});

export const backupFileSchema = z.object({
	format: z.literal(FORMAT),
	version: z.literal(VERSION),
	kind: z.literal('backup'),
	exported_at: timestamp.optional(),
	categories: z.array(backupCategorySchema).max(MAX_CATEGORIES).default([]),
	tags: z.array(backupTagSchema).max(MAX_TAGS).default([]),
	meals: z.array(backupMealSchema).max(MAX_MEALS),
	requests: z.array(backupRequestSchema).max(MAX_REQUESTS).default([]),
	planned_items: z.array(backupPlannedItemSchema).max(MAX_PLANNED_ITEMS).default([])
});

/** Either kind, told apart by `kind` ("meals" or missing vs "backup"). */
export const importFileSchema = z
	.discriminatedUnion('kind', [backupFileSchema, agentFileSchema])
	.meta({
		title: 'meal-inspo import/export file',
		description:
			'Version 1. kind "meals" (or no kind): meals for agents and hand editing. kind "backup": full household backup with file-local ids.'
	});

export type TagRef = z.output<typeof tagRefSchema>;
export type AgentMeal = z.output<typeof agentMealSchema>;
export type AgentFile = z.output<typeof agentFileSchema>;
export type BackupMeal = z.output<typeof backupMealSchema>;
export type BackupFile = z.output<typeof backupFileSchema>;
export type ImportFile = z.output<typeof importFileSchema>;

/** The JSON Schema of an import file, as checked in at static/meal-inspo.schema.json. */
export function importFileJsonSchema() {
	return z.toJSONSchema(importFileSchema, { io: 'input', target: 'draft-2020-12' });
}
