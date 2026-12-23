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
	urls: 100
} as const;

type MealLimits = Record<keyof typeof MEAL_LIMITS, number>;

/** What a backup may hold: any length and count. */
const STORED_LIMITS: MealLimits = {
	name: Infinity,
	bookTitle: Infinity,
	bookPage: Infinity,
	notes: Infinity,
	url: Infinity,
	urls: Infinity
};

/** Longest name of a tag or category. */
export const TAG_NAME_MAX = 100;
/** Longest author of a cookbook. */
export const BOOK_AUTHOR_MAX = 300;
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

export const bookTitleError = atMost(
	MEAL_LIMITS.bookTitle,
	tooLong(de.sources.bookTitle, MEAL_LIMITS.bookTitle)
);
export const bookAuthorError = atMost(
	BOOK_AUTHOR_MAX,
	tooLong(de.sources.bookAuthor, BOOK_AUTHOR_MAX)
);

/** Postgres cannot store the NUL character. */
export const hasNoNul = (value: string) => !value.includes('\0');

/** Adds the limit, or nothing for Infinity, which JSON Schema cannot express. */
const atMostItems = <T extends z.ZodString | z.ZodArray>(schema: T, max: number, error: string) =>
	max === Infinity ? schema : (schema.max(max, error) as T);

const text = (field: string, max: number, base = z.string()) =>
	atMostItems(base, max, tooLong(field, max)).refine(hasNoNul, t('meals.errors.nul', { field }));

export const optionalText = (field: string, max: number) =>
	z.preprocess(blankToUndefined, text(field, max).optional());

/** The URL rules plus the length and character limits. */
const limited = <T extends z.ZodType<string, string>>(url: T, field: string, max: number) =>
	url
		.refine((v) => v.length <= max, tooLong(field, max))
		.refine(hasNoNul, t('meals.errors.nul', { field }));

/** Only http and https: rejects javascript:, data:, ftp: and friends. */
export const httpUrl = z.url({ protocol: /^https?$/, error: msg.url });

/** What a form and a file have in common; the book is an id in one and a title in the other. */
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
		book_page: optionalText(f.bookPage, limits.bookPage),
		effort: z.preprocess(
			blankToUndefined,
			z.coerce
				.number({ error: msg.effort })
				.int(msg.effort)
				.min(1, msg.effort)
				.max(3, msg.effort)
				.optional()
		)
	});

/** False for a name that `normalizeName` folds to nothing, such as one of only combining marks. */
export const isUsableName = (value: string) => /[^\p{M}\s]/u.test(value);

const fileMealSchemaWithin = (limits: MealLimits) =>
	mealSchemaWithin(limits).extend({
		book_title: z.preprocess(
			blankToUndefined,
			text(f.book, limits.bookTitle).refine(isUsableName).optional()
		)
	});

/** Meals that are typed in. Whether the household has the book is checked when it is saved. */
export const mealSchema = mealSchemaWithin(MEAL_LIMITS).extend({
	book_id: optionalText(f.book, Infinity)
});

/** Meals of a meals file. */
export const fileMealSchema = fileMealSchemaWithin(MEAL_LIMITS);

/** Meals of a backup: the same types, without limits, so stored meals always pass. */
export const storedMealSchema = fileMealSchemaWithin(STORED_LIMITS);

/** The optional fields that are the same in the form, the import and the export. */
export const MEAL_FIELDS = ['book_page', 'notes', 'effort'] as const satisfies (keyof MealInput)[];

/** The notes are read by `notes.ts`, as this module is also loaded without the editor. */
export type MealInput = z.output<typeof mealSchema> & { notes?: JSONContent };

export const isHttpUrl = (value: unknown) => httpUrl.safeParse(value).success;
