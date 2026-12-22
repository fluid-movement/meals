// Keeps the submitted meal form while the user signs in again after an expired session. It lives
// in sessionStorage: this tab only, and logout's Clear-Site-Data removes it.
import type { MealFormValues, PickedTag } from '#lib/server/meal-form.ts';

export type MealDraft = { values: MealFormValues; picked: PickedTag[] };

const storageKey = (address: string) => `meal-draft:${address}`;

/** Stores the input under the form's `address` (path and query), so no other form gets it. */
export function keepMealDraft(address: string, form: FormData): void {
	// The meal form has no file fields.
	const text = (name: string) => (form.get(name) ?? '') as string;
	const draft: MealDraft = {
		values: {
			name: text('name'),
			urls: form.getAll('url') as string[],
			book_title: text('book_title'),
			book_page: text('book_page'),
			notes: text('notes'),
			effort: text('effort'),
			prep_minutes: text('prep_minutes'),
			cook_minutes: text('cook_minutes'),
			servings: text('servings'),
			image: text('image')
		},
		picked: form.getAll('tag').map((tag) => JSON.parse(tag as string) as PickedTag)
	};
	try {
		sessionStorage.setItem(storageKey(address), JSON.stringify(draft));
	} catch {
		// Storage is full or blocked: the input is lost, but the login must go on.
	}
}

/** Returns the input kept for `address`, if any, and removes it. Browser only. */
export function takeMealDraft(address: string): MealDraft | null {
	try {
		const stored = sessionStorage.getItem(storageKey(address));
		sessionStorage.removeItem(storageKey(address));
		return stored ? (JSON.parse(stored) as MealDraft) : null;
	} catch {
		return null;
	}
}
