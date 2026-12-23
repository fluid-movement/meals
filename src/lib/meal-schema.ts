// The one validation schema for meal input, shared by the meal forms and the import.
// It accepts raw form values (strings, "" for empty fields) as well as typed JSON values.
import type { JSONContent } from '@tiptap/core';
import { z } from 'zod';
import { de, t } from '#lib/i18n/de.ts';

const msg = de.meals.errors;

/** "" and null count as "not given", so empty form fields stay optional. */
const blankToUndefined = (value: unknown) => {
	if (value === null || value === undefined) return undefined;
	if (typeof value === 'string') {
		const trimmed = value.trim();
		return trimmed === '' ? undefined : trimmed;
	}
	return value;
};

/** Longest accepted values; larger ones are refused by the forms and the import. */
export const MEAL_LIMITS = {
	name: 300,
	bookTitle: 300,
	bookPage: 100,
	notes: 20_000,
	url: 2000,
	urls: 100,
	minutes: 10_000,
	servings: 1000
} as const;

type MealLimits = Record<keyof typeof MEAL_LIMITS, number>;

/** What a backup may hold: any length and count; the numbers fit into the database's columns. */
const STORED_LIMITS: MealLimits = {
	name: Infinity,
	bookTitle: Infinity,
	bookPage: Infinity,
	notes: Infinity,
	url: Infinity,
	urls: Infinity,
	minutes: 2 ** 31 - 1,
	servings: 2 ** 31 - 1
};

/** Longest name of a tag or category. */
export const TAG_NAME_MAX = 100;
/** Longest note of a wish. Notes of planned items are limited like meal notes. */
export const WISH_NOTE_MAX = 500;

/**
 * For typed text outside the meal form: gives the sentence that refuses the value, or undefined
 * when it fits. Surrounding space does not count, as it is not stored.
 */
const atMost = (max: number, message: string) => (value: string) =>
	value.trim().length > max ? message : undefined;
const noteAtMost = (max: number) => atMost(max, t('errors.noteTooLong', { max }));

export const tagNameError = atMost(
	TAG_NAME_MAX,
	t('data.errors.nameTooLong', { max: TAG_NAME_MAX })
);
export const wishNoteError = noteAtMost(WISH_NOTE_MAX);
export const plannedNoteError = noteAtMost(MEAL_LIMITS.notes);

const f = de.meals.fields;
const tooLong = (field: string, max: number) => t('meals.errors.tooLong', { field, max });

/** Postgres cannot store the NUL character. */
export const hasNoNul = (value: string) => !value.includes('\0');

/** Adds the limit, or nothing for Infinity, which JSON Schema cannot express. */
const atMostItems = <T extends z.ZodString | z.ZodArray>(schema: T, max: number, error: string) =>
	max === Infinity ? schema : (schema.max(max, error) as T);

const text = (field: string, max: number, base = z.string()) =>
	atMostItems(base, max, tooLong(field, max)).refine(hasNoNul, t('meals.errors.nul', { field }));

export const optionalText = (field: string, max: number) =>
	z.preprocess(blankToUndefined, text(field, max).optional());

const optionalCount = (field: string, max: number) =>
	z.preprocess(
		blankToUndefined,
		z.coerce
			.number({ error: msg.number })
			.int(msg.number)
			.min(0, msg.number)
			.max(max, t('meals.errors.tooBig', { field, max }))
			.optional()
	);

/** The URL rules plus the length and character limits. */
const limited = <T extends z.ZodType<string, string>>(url: T, field: string, max: number) =>
	url
		.refine((v) => v.length <= max, tooLong(field, max))
		.refine(hasNoNul, t('meals.errors.nul', { field }));

/** Only http and https: rejects javascript:, data:, ftp: and friends. */
export const httpUrl = z.url({ protocol: /^https?$/, error: msg.url });

/** Meal images are external https URLs only. */
export const httpsUrl = z.url({ protocol: /^https$/, error: msg.image });

const mealSchemaWithin = (limits: MealLimits) =>
	z.object({
		name: z.preprocess(
			(value) => (typeof value === 'string' ? value.trim() : value),
			text(f.name, limits.name, z.string({ error: msg.nameRequired }).min(1, msg.nameRequired))
		),
		urls: z.preprocess(
			(value) =>
				(Array.isArray(value) ? value : value === undefined || value === null ? [] : [value])
					.map(blankToUndefined)
					.filter((v) => v !== undefined),
			atMostItems(
				z.array(limited(httpUrl, f.urls, limits.url)),
				limits.urls,
				t('meals.errors.tooManyUrls', { max: limits.urls })
			)
		),
		book_title: optionalText(f.bookTitle, limits.bookTitle),
		book_page: optionalText(f.bookPage, limits.bookPage),
		effort: z.preprocess(
			blankToUndefined,
			z.coerce
				.number({ error: msg.effort })
				.int(msg.effort)
				.min(1, msg.effort)
				.max(3, msg.effort)
				.optional()
		),
		prep_minutes: optionalCount(f.prepMinutes, limits.minutes),
		cook_minutes: optionalCount(f.cookMinutes, limits.minutes),
		servings: optionalCount(f.servings, limits.servings),
		image: z.preprocess(blankToUndefined, limited(httpsUrl, f.image, limits.url).optional())
	});

/** Meals that are typed in or come from a meals file. */
export const mealSchema = mealSchemaWithin(MEAL_LIMITS);

/** Meals of a backup: the same types, without limits, so stored meals always pass. */
export const storedMealSchema = mealSchemaWithin(STORED_LIMITS);

/** The optional fields of a meal, for the form, the import and the export. */
export const MEAL_FIELDS = [
	'book_title',
	'book_page',
	'notes',
	'effort',
	'prep_minutes',
	'cook_minutes',
	'servings',
	'image'
] as const satisfies (keyof MealInput)[];

/** The notes are read by `notes.ts`, as this module is also loaded without the editor. */
export type MealInput = z.output<typeof mealSchema> & { notes?: JSONContent };

export const isHttpUrl = (value: unknown) => httpUrl.safeParse(value).success;

/** For rendering: only an https URL may become an <img src>. */
export function isHttpsUrl(value: string | null | undefined): value is string {
	return !!value && httpsUrl.safeParse(value).success;
}
