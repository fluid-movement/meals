// Reads the meal form (new and edit pages) and validates it with the shared meal schema.
import { z } from 'zod';
import { mealSchema, type MealInput } from '#lib/meal-schema.ts';

/** Raw form values, echoed back to the form when validation fails. */
export type MealFormValues = {
	name: string;
	urls: string[];
	book_title: string;
	book_page: string;
	notes: string;
	effort: string;
	prep_minutes: string;
	cook_minutes: string;
	servings: string;
	image: string;
};

export type MealFormErrors = Partial<Record<keyof MealFormValues, string>>;

export function readMealForm(form: FormData): MealFormValues {
	const text = (name: string) => {
		const value = form.get(name);
		return typeof value === 'string' ? value : '';
	};
	return {
		name: text('name'),
		urls: form.getAll('url').filter((v): v is string => typeof v === 'string'),
		book_title: text('book_title'),
		book_page: text('book_page'),
		notes: text('notes'),
		effort: text('effort'),
		prep_minutes: text('prep_minutes'),
		cook_minutes: text('cook_minutes'),
		servings: text('servings'),
		image: text('image')
	};
}

export function validateMealForm(
	values: MealFormValues
): { ok: true; data: MealInput } | { ok: false; errors: MealFormErrors } {
	const parsed = mealSchema.safeParse(values);
	if (parsed.success) return { ok: true, data: parsed.data };
	const fieldErrors = z.flattenError(parsed.error).fieldErrors as Record<string, string[]>;
	const errors: MealFormErrors = {};
	for (const [key, messages] of Object.entries(fieldErrors)) {
		if (messages?.[0]) errors[key as keyof MealFormValues] = messages[0];
	}
	return { ok: false, errors };
}

/** Form values for editing an existing meal. */
export function mealToFormValues(meal: {
	name: string;
	urls: { url: string }[];
	book_title: string | null;
	book_page: string | null;
	notes: string | null;
	effort: number | null;
	prep_minutes: number | null;
	cook_minutes: number | null;
	servings: number | null;
	image: string | null;
}): MealFormValues {
	const str = (v: string | number | null) => (v === null ? '' : String(v));
	return {
		name: meal.name,
		urls: meal.urls.map((u) => u.url),
		book_title: str(meal.book_title),
		book_page: str(meal.book_page),
		notes: str(meal.notes),
		effort: str(meal.effort),
		prep_minutes: str(meal.prep_minutes),
		cook_minutes: str(meal.cook_minutes),
		servings: str(meal.servings),
		image: str(meal.image)
	};
}

export function emptyMealForm(prefill: { name?: string | null; url?: string | null } = {}) {
	return mealToFormValues({
		name: prefill.name ?? '',
		urls: prefill.url ? [{ url: prefill.url }] : [],
		book_title: null,
		book_page: null,
		notes: null,
		effort: null,
		prep_minutes: null,
		cook_minutes: null,
		servings: null,
		image: null
	});
}
