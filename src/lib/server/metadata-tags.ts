// Tag suggestions from page metadata: resolved against the household's tags and aliases, but
// never created here. The user accepts them explicitly in the tag picker.
import { normalizeName } from '#lib/normalize.ts';
import type { ReadDb } from './db/write';
import { resolveTag } from './tags';

export type TagSuggestion = { id: string | null; name: string; category_id: string | null };

/** Existing tags (by name or alias) keep their id and display name; the rest stay new names. */
export async function suggestedTags(
	db: ReadDb,
	householdId: string,
	names: string[]
): Promise<TagSuggestion[]> {
	const seen = new Set<string>();
	const out: TagSuggestion[] = [];
	for (const name of names) {
		const existing = await resolveTag(db, householdId, name);
		const key = existing ? `id:${existing.id}` : `new:${normalizeName(name)}`;
		if (seen.has(key)) continue;
		seen.add(key);
		out.push(
			existing
				? { id: existing.id, name: existing.name, category_id: existing.category_id }
				: { id: null, name, category_id: null }
		);
	}
	return out;
}
