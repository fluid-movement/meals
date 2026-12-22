// Name matching shared by the meal list and the search: substring hits on the folded name, plus
// fuzzy hits via pg_trgm word_similarity (no index: a few hundred names need none).
// Every query is folded with normalizeName before it reaches SQL.
import { sql, type AnyColumn, type SQL } from 'drizzle-orm';
import { meal } from './db/schema';

/** Minimum word_similarity(query, name_normalized) for a fuzzy hit (one typo in a long word). */
export const FUZZY_THRESHOLD = 0.3;
/** Shorter queries only match as substrings: a 2-3 letter query is too short to be fuzzy. */
export const FUZZY_MIN_LENGTH = 4;

/** Escapes LIKE wildcards so user input matches literally (used with ESCAPE '\'). */
export function escapeLike(value: string): string {
	return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

/** `column like %value%`, wildcards in value matched literally. */
export function contains(column: AnyColumn, value: string, op: 'like' | 'ilike'): SQL {
	return sql`${column} ${sql.raw(op)} ${`%${escapeLike(value)}%`} escape '\\'`;
}

/**
 * A fuzzy match of the folded query against the folded meal name (word_similarity >= threshold),
 * or undefined if the query is too short.
 */
export function fuzzyName(folded: string): SQL | undefined {
	if (folded.length < FUZZY_MIN_LENGTH) return undefined;
	return sql`word_similarity(${folded}, ${meal.name_normalized}) >= ${FUZZY_THRESHOLD}`;
}

/** Order key: 0 for exact/substring hits, 1 for fuzzy-only hits. */
export function substringFirst(substring: SQL): SQL {
	return sql`case when ${substring} then 0 else 1 end`;
}
