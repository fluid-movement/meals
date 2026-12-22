import { eq } from 'drizzle-orm';
import type { Db } from '../lib/server/db/index';
import { household } from '../lib/server/db/schema';
import type { ReadDb } from '../lib/server/db/write';

export const DEFAULT_HOUSEHOLD_NAME = 'Household';

/**
 * Picks the household a new user joins, creating the first one when none exist.
 * - `--household <name|id>`: an id or exact name match; with no households yet it names the first.
 * - no flag: creates the first household, or joins the only one; with several it is an error.
 */
export async function assignHousehold(
	db: Db,
	requested?: string
): Promise<{ id: string; created: boolean }> {
	const all = await db.select().from(household).orderBy(household.created_at, household.id);

	if (requested) {
		const match = all.find((h) => h.id === requested) ?? all.find((h) => h.name === requested);
		if (match) return { id: match.id, created: false };
		if (all.length === 0) return { id: await createHousehold(db, requested), created: true };
		throw new Error(
			`Unknown household "${requested}". Existing households: ${all.map((h) => `${h.name} (${h.id})`).join(', ')}.`
		);
	}

	if (all.length === 0) {
		return { id: await createHousehold(db, DEFAULT_HOUSEHOLD_NAME), created: true };
	}
	if (all.length === 1) return { id: all[0].id, created: false };
	throw new Error(
		`There are ${all.length} households; pass --household <name|id>. ` +
			`Existing: ${all.map((h) => `${h.name} (${h.id})`).join(', ')}.`
	);
}

async function createHousehold(db: Db, name: string): Promise<string> {
	const [row] = await db.insert(household).values({ name }).returning();
	return row.id;
}

export async function findHouseholdById(db: ReadDb, id: string) {
	const [row] = await db.select().from(household).where(eq(household.id, id));
	return row;
}
