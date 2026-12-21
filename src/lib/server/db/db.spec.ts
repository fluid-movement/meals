import { afterEach, describe, expect, it } from 'vitest';
import { createTestDb, type TestDb } from '../test/db';

let t: TestDb | undefined;
afterEach(() => t?.cleanup());

describe('createDb', () => {
	it('sets WAL, foreign keys and busy timeout', () => {
		t = createTestDb();
		const client = t.db.$client;
		expect(client.pragma('journal_mode', { simple: true })).toBe('wal');
		expect(client.pragma('foreign_keys', { simple: true })).toBe(1);
		expect(client.pragma('busy_timeout', { simple: true })).toBe(5000);
	});

	it('enforces foreign keys from the migrated schema', () => {
		t = createTestDb();
		const insert = t.db.$client.prepare(
			"insert into meal (id, household_id, name, name_normalized, created_at, updated_at) values ('m1', 'missing', 'Pasta', 'pasta', 0, 0)"
		);
		expect(() => insert.run()).toThrow(/FOREIGN KEY/);
	});
});
