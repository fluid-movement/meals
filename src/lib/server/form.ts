// The one reader of the text fields of form actions. Limits are checked by the actions, with the
// rules in #lib/meal-schema.ts.
import { withoutNul } from '#lib/search-filters.ts';

const clean = (value: FormDataEntryValue | null) =>
	// Postgres cannot store the NUL character.
	typeof value === 'string' ? withoutNul(value) : '';

/** The text of a field; "" when it is missing or a file. */
export function formText(form: FormData, name: string): string {
	return clean(form.get(name));
}

/** The texts of a repeated field, in the form's order. */
export function formTexts(form: FormData, name: string): string[] {
	return form.getAll(name).map(clean);
}
