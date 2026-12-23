// Reads the meal form (new and edit pages) and validates it with the shared meal schema.
import type { JSONContent } from '@tiptap/core';
import { z } from 'zod';
import { mealSchema, tagNameError, type MealInput } from '#lib/meal-schema.ts';
import { notesInputSchema } from '#lib/notes.ts';
import { withoutNul } from '#lib/search-filters.ts';
import { formText, formTexts } from './form';

const formSchema = mealSchema.extend({ notes: notesInputSchema });

/** Raw form values, echoed back to the form when validation fails. */
export type MealFormValues = {
	name: string;
	urls: string[];
	/** The chosen cookbook's id, or ''. */
	book_id: string;
	book_page: string;
	/** The document as JSON, or ''. */
	notes: string;
	effort: string;
};

export type MealFormErrors = Partial<Record<keyof MealFormValues | 'tags', string>>;

export function readMealForm(form: FormData): MealFormValues {
	const text = (name: string) => formText(form, name);
	return {
		name: text('name'),
		urls: formTexts(form, 'url'),
		book_id: text('book_id'),
		book_page: text('book_page'),
		notes: text('notes'),
		effort: text('effort')
	};
}

export function validateMealForm(
	values: MealFormValues,
	picked: PickedTag[]
): { ok: true; data: MealInput } | { ok: false; errors: MealFormErrors } {
	const parsed = formSchema.safeParse(values);
	// Only a tag without an id is typed text that may be created.
	const tags = picked
		.filter((p) => !p.id)
		.map((p) => tagNameError(p.name))
		.find((message) => message !== undefined);
	if (parsed.success && !tags) return { ok: true, data: parsed.data };
	const errors: MealFormErrors = tags ? { tags } : {};
	if (!parsed.success) {
		const fieldErrors = z.flattenError(parsed.error).fieldErrors as Record<string, string[]>;
		for (const [key, messages] of Object.entries(fieldErrors)) {
			if (messages?.[0]) errors[key as keyof MealFormValues] = messages[0];
		}
	}
	return { ok: false, errors };
}

/** Form values for editing an existing meal. */
export function mealToFormValues(meal: {
	name: string;
	urls: { url: string }[];
	book_id: string | null;
	book_page: string | null;
	notes: JSONContent | null;
	effort: number | null;
}): MealFormValues {
	const str = (v: string | number | null) => (v === null ? '' : String(v));
	return {
		name: meal.name,
		urls: meal.urls.map((u) => u.url),
		book_id: str(meal.book_id),
		book_page: str(meal.book_page),
		notes: meal.notes ? JSON.stringify(meal.notes) : '',
		effort: str(meal.effort)
	};
}

export function emptyMealForm(prefill: { name?: string | null; url?: string | null } = {}) {
	return mealToFormValues({
		name: prefill.name ?? '',
		urls: prefill.url ? [{ url: prefill.url }] : [],
		book_id: null,
		book_page: null,
		notes: null,
		effort: null
	});
}

/** A tag chosen in the meal form: an existing tag (id) or a new one (name and optional category). */
export type PickedTag = { id: string | null; name: string; category_id: string | null };

/** Reads the `tag` fields (JSON, one per chosen tag); malformed entries are dropped. */
export function readPickedTags(form: FormData): PickedTag[] {
	const out: PickedTag[] = [];
	for (const raw of formTexts(form, 'tag')) {
		try {
			const v = JSON.parse(raw) as Partial<PickedTag>;
			// JSON escapes can still carry a NUL.
			const clean = (value: unknown) => (typeof value === 'string' ? withoutNul(value) : '');
			const id = clean(v.id) || null;
			const name = clean(v.name);
			const category_id = clean(v.category_id) || null;
			if (id || name.trim()) out.push({ id, name, category_id });
		} catch {
			// ignore malformed entry
		}
	}
	return out;
}
