import { beforeEach, describe, expect, it } from 'vitest';
import { asc, eq } from 'drizzle-orm';
import { mealSchema } from '#lib/meal-schema.ts';
import { runImport } from '../import';
import { archiveMeal, createMeal } from '../meals';
import { createPlannedItem, deletePlannedItem } from '../plan';
import { requestMeal } from '../requests';
import { createCategory, createTag, deleteCategory, updateTag } from '../tags';
import { useTestDb } from '../test/db';
import type { Db } from './index';
import { household, meal, plannedItem, requestedMeal, tag } from './schema';
import { householdWrite, type ReadDb } from './write';

const t = useTestDb();
let home: string;

const add = (db: ReadDb, name: string) => createMeal(db, home, mealSchema.parse({ name }));
const names = async () =>
	(await t.db.select({ name: meal.name }).from(meal).orderBy(asc(meal.name))).map((m) => m.name);
/** A query error that the caller swallows; Postgres then aborts the transaction. */
const swallowedError = (tx: Db) =>
	tx
		.insert(meal)
		.values({ household_id: 'gone', name: 'x', name_normalized: 'x' })
		.catch(() => {});

beforeEach(async () => {
	[{ id: home }] = await t.db.insert(household).values({ name: 'Home' }).returning();
});

describe('householdWrite', () => {
	it('stores the work and returns the result, also a plain false', async () => {
		const result = await householdWrite(t.db, home, async (tx) => {
			await add(tx, 'a');
			return false;
		});
		expect(result).toBe(false);
		expect(await names()).toEqual(['a']);
	});

	it('ok: false after a write leaves nothing behind and is returned', async () => {
		const result = await householdWrite(t.db, home, async (tx) => {
			await add(tx, 'a');
			return { ok: false, reason: 'x' };
		});
		expect(result).toEqual({ ok: false, reason: 'x' });
		expect(await names()).toEqual([]);
	});

	it('throws when fn swallowed a query error, instead of reporting success', async () => {
		await expect(
			householdWrite(t.db, home, async (tx) => {
				await add(tx, 'a');
				await swallowedError(tx);
				return { ok: true };
			})
		).rejects.toThrow();
		expect(await names()).toEqual([]);
	});

	it('a failed inner call undoes only its own part', async () => {
		await householdWrite(t.db, home, async (tx) => {
			await add(tx, 'a');
			await householdWrite(tx, home, async (inner) => {
				await add(inner, 'b');
				return { ok: false };
			});
			await householdWrite(tx, home, async (inner) => {
				await add(inner, 'c');
				await swallowedError(inner);
			}).catch(() => {});
			await add(tx, 'd');
		});
		expect(await names()).toEqual(['a', 'd']);
	});
});

it('ReadDb offers no way to write', () => {
	// Only type checked (pnpm check), never called. What ReadDb lacks has no type for eslint.
	/* eslint-disable @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return */
	const dataFunction = (db: ReadDb) => [
		// @ts-expect-error no insert
		db.insert(meal),
		// @ts-expect-error no update
		db.update(meal),
		// @ts-expect-error no delete
		db.delete(meal),
		// @ts-expect-error no with, which leads to insert, update and delete
		db.with(),
		// @ts-expect-error no transaction, which hands out the full type
		db.transaction(async () => {}),
		// @ts-expect-error no raw SQL
		db.execute('select 1'),
		// @ts-expect-error no connection pool
		db.$client
	];
	/* eslint-enable @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return */
	expect(dataFunction).toBeTypeOf('function');
});

describe('two people at the same time', () => {
	const ROUNDS = 15;
	/** Starts both at once, in alternating order. */
	const both = <A, B>(round: number, a: () => Promise<A>, b: () => Promise<B>) =>
		round % 2 === 0 ? Promise.all([a(), b()]) : Promise.all([b(), a()]);

	it('two plan writes keep the slot numbered without gaps or duplicates', async () => {
		const meal_id = await add(t.db, 'Pasta');
		for (let round = 0; round < ROUNDS; round++) {
			const target = { date: `2027-01-${10 + round}`, slot: 'dinner', meal_id } as const;
			const first = await createPlannedItem(t.db, home, target);
			await createPlannedItem(t.db, home, target);
			if (!first.ok) throw new Error(first.reason);
			await both(
				round,
				() => createPlannedItem(t.db, home, target),
				() => deletePlannedItem(t.db, home, first.id)
			);
			await both(
				round,
				() => createPlannedItem(t.db, home, target),
				() => createPlannedItem(t.db, home, target)
			);
			const rows = await t.db
				.select({ n: plannedItem.sort_order })
				.from(plannedItem)
				.where(eq(plannedItem.date, target.date))
				.orderBy(asc(plannedItem.sort_order));
			expect(rows.map((r) => r.n)).toEqual([0, 1, 2, 3]);
		}
	});

	it('a tag gets a category while that category is deleted', async () => {
		const { id } = (await createTag(t.db, home, 'Nudel'))!;
		for (let round = 0; round < ROUNDS; round++) {
			const category = (await createCategory(t.db, home, `Kategorie ${round}`))!;
			await both(
				round,
				() => updateTag(t.db, home, id, { name: 'Nudel', category_id: category.id }),
				() => deleteCategory(t.db, home, category.id)
			);
			expect(await t.db.select().from(tag)).toMatchObject([{ id, category_id: null }]);
		}
	});

	it('a meal is requested while it is archived: no wish is left for an archived meal', async () => {
		for (let round = 0; round < ROUNDS; round++) {
			const id = await add(t.db, `Meal ${round}`);
			await both(
				round,
				() => requestMeal(t.db, home, id, null),
				() => archiveMeal(t.db, home, id, new Date())
			);
			expect(await t.db.select().from(requestedMeal)).toEqual([]);
		}
	});

	it('two identical imports create each meal, tag and category once', async () => {
		const file = JSON.stringify({
			format: 'meal-inspo',
			version: 1,
			meals: [{ name: 'Suppe', tags: [{ name: 'Warm', category: 'Art' }] }, { name: 'Salat' }]
		});
		const run = () => runImport(t.db, home, file, { dryRun: false });
		const reports = await Promise.all([run(), run()]);
		expect(reports.map((r) => r.result!.created).sort()).toEqual([0, 2]);
		expect(await names()).toEqual(['Salat', 'Suppe']);
		expect(await t.db.select().from(tag)).toHaveLength(1);
	});
});
