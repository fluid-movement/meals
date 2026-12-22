import { sql } from 'drizzle-orm';
import type { Db } from './index';

/** What data functions take: reads only. `householdWrite` is the one way to a database that writes. */
export type ReadDb = Omit<
	Db,
	| '$client'
	| 'with'
	| 'insert'
	| 'update'
	| 'delete'
	| 'transaction'
	| 'execute'
	| 'refreshMaterializedView'
>;

class Undo extends Error {
	constructor(readonly result: unknown) {
		super('rolled back');
	}
}

/**
 * One transaction under the household's lock, so writes to one household run one after another.
 * A result with `ok: false` rolls it back and is returned; anything else, a plain `false` too,
 * commits, so check before you write. A nested call must get the outer `tx`: with `db` it waits for
 * its own lock.
 */
export async function householdWrite<T>(
	db: ReadDb,
	householdId: string,
	fn: (tx: Db) => Promise<T>
): Promise<T> {
	try {
		return await (db as Db).transaction(async (tx) => {
			await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${householdId}))`);
			const result = await fn(tx);
			if (typeof result === 'object' && result !== null && 'ok' in result && result.ok === false)
				throw new Undo(result);
			// Postgres turns the commit of an aborted transaction into a silent rollback: make it throw.
			await tx.execute(sql`select 1`);
			return result;
		});
	} catch (error) {
		if (error instanceof Undo) return error.result as T;
		throw error;
	}
}
