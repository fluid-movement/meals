// Per-household advisory locks, held until the surrounding transaction ends (and re-entrant within
// it). Take them first, before any row lock or read that the writes rely on; otherwise two
// transactions can wait for each other again. Lock order: import lock, then tag lock, then plan
// lock. Nothing that holds the plan or tag lock may take the import lock, and nothing that holds the
// plan lock may take the tag lock.
import { sql } from 'drizzle-orm';
import type { Db } from './db/index';

async function lock(tx: Db, name: 'import' | 'plan' | 'tags', householdId: string): Promise<void> {
	await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${name}), hashtext(${householdId}))`);
}

/** One import per household at a time. */
export const lockImport = (tx: Db, householdId: string) => lock(tx, 'import', householdId);

/** Every transaction that writes planned_item (and whatever deletes requests along with it). */
export const lockPlan = (tx: Db, householdId: string) => lock(tx, 'plan', householdId);

/**
 * Saving a meal's tags, importing, creating categories, and renaming, merging or deleting tags and
 * categories.
 */
export const lockTags = (tx: Db, householdId: string) => lock(tx, 'tags', householdId);
