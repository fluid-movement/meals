import { eq } from 'drizzle-orm';
import type { Db } from '../lib/server/db/index';
import { household } from '../lib/server/db/schema';

export const DEFAULT_HOUSEHOLD_NAME = 'Household';

/**
 * Picks the household a new user joins, creating the first one when none exist.
 * - `--household <name|id>`: an id or exact name match; with no households yet it names the first.
 * - no flag: creates the first household, or joins the only one; with several it is an error.
 */
export function assignHousehold(db: Db, requested?: string): { id: string; created: boolean } {
	const all = db.select().from(household).all();

	if (requested) {
		const match = all.find((h) => h.id === requested) ?? all.find((h) => h.name === requested);
		if (match) return { id: match.id, created: false };
		if (all.length === 0) return { id: createHousehold(db, requested), created: true };
		throw new Error(
			`Unknown household "${requested}". Existing households: ${all.map((h) => `${h.name} (${h.id})`).join(', ')}.`
		);
	}

	if (all.length === 0) return { id: createHousehold(db, DEFAULT_HOUSEHOLD_NAME), created: true };
	if (all.length === 1) return { id: all[0].id, created: false };
	throw new Error(
		`There are ${all.length} households; pass --household <name|id>. ` +
			`Existing: ${all.map((h) => `${h.name} (${h.id})`).join(', ')}.`
	);
}

function createHousehold(db: Db, name: string): string {
	const [row] = db.insert(household).values({ name }).returning().all();
	return row.id;
}

export function findHouseholdById(db: Db, id: string) {
	return db.select().from(household).where(eq(household.id, id)).get();
}
