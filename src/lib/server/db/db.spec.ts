import { describe, expect, it, vi } from 'vitest';
import { useTestDb } from '../test/db';
import { createDb } from './index';

const t = useTestDb();

const insertMeal = (householdId: string, extra = '') =>
	t.db.$client.query(
		`insert into meal (id, household_id, name, name_normalized${extra ? ', effort' : ''})
		 values ('m1', $1, 'Pasta', 'pasta'${extra ? `, ${extra}` : ''})`,
		[householdId]
	);

describe('migrated schema', () => {
	it('enforces foreign keys', async () => {
		await expect(insertMeal('missing')).rejects.toThrow(/foreign key/);
	});

	it('keeps effort within 1-3', async () => {
		await t.db.$client.query("insert into household (id, name) values ('h1', 'Home')");
		await expect(insertMeal('h1', '4')).rejects.toThrow(/meal_effort_range/);
		await insertMeal('h1', '3');
	});

	it('has pg_trgm and a trigram index on meal.name_normalized', async () => {
		const ext = await t.db.$client.query("select 1 from pg_extension where extname = 'pg_trgm'");
		expect(ext.rowCount).toBe(1);
		const { rows } = await t.db.$client.query<{ indexdef: string }>(
			"select indexdef from pg_indexes where indexname = 'meal_name_normalized_trgm_idx'"
		);
		expect(rows[0].indexdef).toMatch(/USING gin \(name_normalized gin_trgm_ops\)/);
	});
});

describe('createDb', () => {
	it('survives losing an idle connection, as in a Postgres restart', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const { $client: pool } = createDb(t.url, { max: 1 });
		try {
			const pid = async () =>
				(await pool.query<{ pid: number }>('select pg_backend_pid() as pid')).rows[0].pid;
			const lost = await pid();
			await t.db.$client.query('select pg_terminate_backend($1)', [lost]);
			// Without the pool's error handler this is an uncaught exception and nothing is logged.
			await vi.waitFor(() =>
				expect(log).toHaveBeenCalledWith('[db] idle connection error:', expect.any(String))
			);
			expect(await pid()).not.toBe(lost);
		} finally {
			await pool.end();
			log.mockRestore();
		}
	});
});
