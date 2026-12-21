// The one validation schema for meal input, shared by the meal forms and the import.
// It accepts raw form values (strings, "" for empty fields) as well as typed JSON values.
import { z } from 'zod';
import { de } from '#lib/i18n/de.ts';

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

const optionalText = z.preprocess(blankToUndefined, z.string().optional());

const optionalCount = z.preprocess(
	blankToUndefined,
	z.coerce.number({ error: msg.number }).int(msg.number).min(0, msg.number).optional()
);

/** Only http and https: rejects javascript:, data:, ftp: and friends. */
export const httpUrl = z.url({ protocol: /^https?$/, error: msg.url });

/** Meal images are external https URLs only. */
export const httpsUrl = z.url({ protocol: /^https$/, error: msg.image });

export const mealSchema = z.object({
	name: z.preprocess(
		(value) => (typeof value === 'string' ? value.trim() : value),
		z.string({ error: msg.nameRequired }).min(1, msg.nameRequired)
	),
	urls: z.preprocess(
		(value) =>
			(Array.isArray(value) ? value : value === undefined || value === null ? [] : [value])
				.map(blankToUndefined)
				.filter((v) => v !== undefined),
		z.array(httpUrl)
	),
	book_title: optionalText,
	book_page: optionalText,
	notes: optionalText,
	effort: z.preprocess(
		blankToUndefined,
		z.coerce
			.number({ error: msg.effort })
			.int(msg.effort)
			.min(1, msg.effort)
			.max(3, msg.effort)
			.optional()
	),
	prep_minutes: optionalCount,
	cook_minutes: optionalCount,
	servings: optionalCount,
	image: z.preprocess(blankToUndefined, httpsUrl.optional())
});

export type MealInput = z.output<typeof mealSchema>;

/** For rendering: only an https URL may become an <img src>. */
export function isHttpsUrl(value: string | null | undefined): value is string {
	return !!value && httpsUrl.safeParse(value).success;
}
