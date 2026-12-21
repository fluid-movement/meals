import { afterEach, describe, expect, it } from 'vitest';
import { createAuth } from './auth';
import { createTestDb, type TestDb } from './test/db';

let t: TestDb | undefined;
afterEach(() => t?.cleanup());

describe('createAuth', () => {
	it('loads without SvelteKit modules and declares household_id as server-only', () => {
		t = createTestDb();
		const auth = createAuth(t.db, { baseURL: 'http://localhost', secret: 'x'.repeat(32) });
		const field = auth.options.user?.additionalFields?.household_id;
		expect(field).toMatchObject({ type: 'string', required: true, input: false });
	});
});
