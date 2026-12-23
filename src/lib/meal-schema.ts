// The one validation schema for meal input, shared by the meal forms and the import.
// It accepts raw form values (strings, "" for empty fields) as well as typed JSON values.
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

const text = (field: string, max: number) =>
	z.string().max(max, tooLong(field, max)).refine(hasNoNul, t('meals.errors.nul', { field }));

const optionalText = (field: string, max: number) =>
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
const limited = <T extends z.ZodType<string, string>>(url: T, field: string) =>
	url
		.refine((v) => v.length <= MEAL_LIMITS.url, tooLong(field, MEAL_LIMITS.url))
		.refine(hasNoNul, t('meals.errors.nul', { field }));

/** Only http and https: rejects javascript:, data:, ftp: and friends. */
export const httpUrl = z.url({ protocol: /^https?$/, error: msg.url });

/** Meal images are external https URLs only. */
export const httpsUrl = z.url({ protocol: /^https$/, error: msg.image });

export const mealSchema = z.object({
	name: z.preprocess(
		(value) => (typeof value === 'string' ? value.trim() : value),
		z
			.string({ error: msg.nameRequired })
			.min(1, msg.nameRequired)
			.max(MEAL_LIMITS.name, tooLong(f.name, MEAL_LIMITS.name))
			.refine(hasNoNul, t('meals.errors.nul', { field: f.name }))
	),
	urls: z.preprocess(
		(value) =>
			(Array.isArray(value) ? value : value === undefined || value === null ? [] : [value])
				.map(blankToUndefined)
				.filter((v) => v !== undefined),
		z
			.array(limited(httpUrl, f.urls))
			.max(MEAL_LIMITS.urls, t('meals.errors.tooManyUrls', { max: MEAL_LIMITS.urls }))
	),
	book_title: optionalText(f.bookTitle, MEAL_LIMITS.bookTitle),
	book_page: optionalText(f.bookPage, MEAL_LIMITS.bookPage),
	notes: optionalText(f.notes, MEAL_LIMITS.notes),
	effort: z.preprocess(
		blankToUndefined,
		z.coerce
			.number({ error: msg.effort })
			.int(msg.effort)
			.min(1, msg.effort)
			.max(3, msg.effort)
			.optional()
	),
	prep_minutes: optionalCount(f.prepMinutes, MEAL_LIMITS.minutes),
	cook_minutes: optionalCount(f.cookMinutes, MEAL_LIMITS.minutes),
	servings: optionalCount(f.servings, MEAL_LIMITS.servings),
	image: z.preprocess(blankToUndefined, limited(httpsUrl, f.image).optional())
});

export type MealInput = z.output<typeof mealSchema>;

/** For rendering: only an https URL may become an <img src>. */
export function isHttpsUrl(value: string | null | undefined): value is string {
	return !!value && httpsUrl.safeParse(value).success;
}
