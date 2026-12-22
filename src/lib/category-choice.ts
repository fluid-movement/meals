// A Select item cannot have an empty value, so "no category" is the sentinel `none` in category
// Selects. It travels as the posted `category_id` and is read back as null.

export const NO_CATEGORY = 'none';

/** The category id a posted or picked Select value stands for: null for "no category". */
export function categoryIdOf(value: string | null | undefined): string | null {
	return !value || value === NO_CATEGORY ? null : value;
}
