import { de } from './i18n/de.ts';

export type TagGroup<T> = { key: string | null; label: string; tags: T[] };

/**
 * Tags by category, both in the order given; tags without a (known) category come last. Categories
 * without tags are left out.
 */
export function groupTags<T extends { category_id: string | null }>(
	tags: T[],
	categories: { id: string; name: string }[]
): TagGroup<T>[] {
	const known = new Set(categories.map((c) => c.id));
	return [
		...categories.map((c) => ({
			key: c.id,
			label: c.name,
			tags: tags.filter((tag) => tag.category_id === c.id)
		})),
		{
			key: null,
			label: de.tags.picker.uncategorized,
			tags: tags.filter((tag) => tag.category_id === null || !known.has(tag.category_id))
		}
	].filter((group) => group.tags.length > 0);
}
