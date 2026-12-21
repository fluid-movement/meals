import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAuth, type Auth } from '../lib/server/auth';
import {
	household,
	meal,
	plannedItem,
	requestedMeal,
	session,
	user
} from '../lib/server/db/schema';
import { createTestDb, type TestDb } from '../lib/server/test/db';
import { signInViaHandler } from '../lib/server/sign-in';
import { CliError, createUser, deleteUser, linkUser, listUsers, resetPassword } from './commands';
import { assignHousehold } from './households';
import { openExistingDb } from './open-db';

const PASSWORD = 'correct horse battery';
let t: TestDb;
let auth: Auth;

beforeEach(() => {
	t = createTestDb();
	auth = createAuth(t.db, { secret: 'x'.repeat(32) });
});
afterEach(() => t.cleanup());

const ctx = () => ({ db: t.db, auth });

async function addUser(username: string, householdName?: string) {
	return createUser(ctx(), { username, password: PASSWORD, household: householdName });
}

function addSession(userId: string, token: string) {
	t.db
		.insert(session)
		.values({
			id: token,
			token,
			userId,
			expiresAt: new Date(Date.now() + 1e6),
			updatedAt: new Date()
		})
		.run();
}

function sessionsOf(userId: string) {
	return t.db.select().from(session).where(eq(session.userId, userId)).all();
}

function referenceRows(householdId: string, userId: string) {
	const [m] = t.db
		.insert(meal)
		.values({ household_id: householdId, name: 'Soup', name_normalized: 'soup' })
		.returning()
		.all();
	t.db
		.insert(plannedItem)
		.values({
			household_id: householdId,
			date: '2026-12-21',
			slot: 'dinner',
			meal_id: m.id,
			cook_user_id: userId
		})
		.run();
	t.db
		.insert(requestedMeal)
		.values({ household_id: householdId, meal_id: m.id, requested_by: userId })
		.run();
}

describe('create and usernames', () => {
	it('stores the username lowercased and defaults the display name to it', async () => {
		await createUser(ctx(), { username: '  Anna.B ', password: PASSWORD });
		await createUser(ctx(), { username: 'ben', name: ' Ben ', password: PASSWORD });
		expect(listUsers(t.db).map(({ username, name }) => ({ username, name }))).toEqual([
			{ username: 'anna.b', name: 'anna.b' },
			{ username: 'ben', name: 'Ben' }
		]);
	});

	it('rejects a duplicate username in any case', async () => {
		await addUser('anna');
		await expect(addUser('ANNA')).rejects.toThrow(/already exists/);
		expect(listUsers(t.db)).toHaveLength(1);
	});

	it.each(['', '  ', 'ab', 'a'.repeat(33), 'anna b', 'anna@home', 'änna'])(
		'rejects the invalid username %j',
		async (username) => {
			await expect(addUser(username)).rejects.toThrow(CliError);
			expect(listUsers(t.db)).toHaveLength(0);
		}
	);

	it('accepts letters, digits, underscore, dot and hyphen up to 32 characters', async () => {
		await addUser('a_b.c-1');
		await addUser('x'.repeat(32));
		expect(listUsers(t.db)).toHaveLength(2);
	});

	it('creates a user who can sign in with the username in any case', async () => {
		await addUser('anna');
		const response = await signInViaHandler(
			auth,
			new Request('http://localhost/login', { method: 'POST' }),
			{ username: 'Anna', password: PASSWORD }
		);
		expect(response.status).toBe(200);
	});

	it('errors on an unknown username', async () => {
		await expect(resetPassword(ctx(), 'nobody', PASSWORD)).rejects.toThrow(/No user named nobody/);
		await expect(deleteUser(ctx(), 'nobody', true)).rejects.toThrow(/No user named nobody/);
	});
});

describe('household assignment', () => {
	it('creates the first household, then new users join the only one', async () => {
		const a = await addUser('anna');
		const b = await addUser('ben');
		expect(a.householdCreated).toBe(true);
		expect(b.householdCreated).toBe(false);
		expect(b.householdId).toBe(a.householdId);
		expect(t.db.select().from(household).all()).toHaveLength(1);
	});

	it('requires --household when several exist and resolves by name or id', async () => {
		const a = await addUser('anna', 'One');
		t.db.insert(household).values({ name: 'Two' }).run();
		expect(() => assignHousehold(t.db)).toThrow(/--household/);
		expect(assignHousehold(t.db, 'One').id).toBe(a.householdId);
		expect(assignHousehold(t.db, a.householdId).id).toBe(a.householdId);
		expect(() => assignHousehold(t.db, 'Nope')).toThrow(/Unknown household/);
	});
});

describe('passwords', () => {
	it('rejects a too short password on create and reset', async () => {
		await expect(createUser(ctx(), { username: 'anna', password: 'short' })).rejects.toThrow(
			/at least 12/
		);
		await addUser('anna');
		await expect(resetPassword(ctx(), 'anna', 'short')).rejects.toThrow(/at least 12/);
	});

	it("reset-password sets a hash that verifies and deletes only that user's sessions", async () => {
		const a = await addUser('anna');
		const b = await addUser('ben');
		addSession(a.userId, 'ta');
		addSession(b.userId, 'tb');
		await resetPassword(ctx(), 'ANNA', 'another long password');
		expect(sessionsOf(a.userId)).toHaveLength(0);
		expect(sessionsOf(b.userId)).toHaveLength(1);
		const c = await auth.$context;
		const found = await c.internalAdapter.findAccounts(a.userId);
		expect(
			await c.password.verify({ hash: found[0].password!, password: 'another long password' })
		).toBe(true);
	});
});

describe('delete', () => {
	it('requires --confirm', async () => {
		await addUser('anna');
		await expect(deleteUser(ctx(), 'anna', false)).rejects.toThrow(/--confirm/);
		expect(listUsers(t.db)).toHaveLength(1);
	});

	it('nulls references, keeps planned items and the household', async () => {
		const a = await addUser('anna');
		referenceRows(a.householdId, a.userId);
		addSession(a.userId, 'ta');
		await deleteUser(ctx(), 'anna', true);
		expect(listUsers(t.db)).toHaveLength(0);
		expect(t.db.select().from(session).all()).toHaveLength(0);
		const items = t.db.select().from(plannedItem).all();
		expect(items).toHaveLength(1);
		expect(items[0].cook_user_id).toBeNull();
		expect(t.db.select().from(requestedMeal).all()[0].requested_by).toBeNull();
		expect(t.db.select().from(household).all()).toHaveLength(1);
	});
});

describe('link', () => {
	it('moves only the user, nulls old references and deletes sessions', async () => {
		const a = await addUser('anna', 'One');
		const other = t.db.insert(household).values({ name: 'Two' }).returning().get();
		referenceRows(a.householdId, a.userId);
		addSession(a.userId, 'ta');
		await linkUser(ctx(), 'Anna', other.id);
		const moved = t.db.select().from(user).where(eq(user.id, a.userId)).get()!;
		expect(moved.household_id).toBe(other.id);
		expect(sessionsOf(a.userId)).toHaveLength(0);
		const item = t.db.select().from(plannedItem).get()!;
		expect(item.household_id).toBe(a.householdId);
		expect(item.cook_user_id).toBeNull();
		expect(t.db.select().from(requestedMeal).get()!.requested_by).toBeNull();
	});
});

describe('opening the database', () => {
	it('errors on a missing file without creating it', () => {
		const dir = mkdtempSync(join(tmpdir(), 'meal-inspo-cli-'));
		try {
			expect(() => openExistingDb(dir)).toThrow(/does not exist/);
			expect(existsSync(join(dir, 'app.db'))).toBe(false);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});

	it('errors on an unmigrated database', () => {
		const dir = mkdtempSync(join(tmpdir(), 'meal-inspo-cli-'));
		try {
			const db = createTestDbAt(dir);
			db.close();
			expect(() => openExistingDb(dir)).toThrow(/not migrated/);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});
});

function createTestDbAt(dir: string) {
	return new Database(join(dir, 'app.db'));
}

describe('bundle', () => {
	it('builds and runs `user list` against a migrated temp DB', async () => {
		await addUser('anna');
		t.db.$client.pragma('wal_checkpoint(TRUNCATE)');
		// Externals resolve from node_modules, so the bundle must live inside the project.
		const out = join(process.cwd(), 'dist', 'cli.js');
		execFileSync(
			'pnpm',
			[
				'exec',
				'esbuild',
				'src/cli/index.ts',
				'--bundle',
				'--platform=node',
				'--format=esm',
				'--target=node24',
				'--packages=external',
				`--outfile=${out}`
			],
			{ cwd: process.cwd(), stdio: 'pipe' }
		);
		const run = spawnSync('node', [out, 'user', 'list'], {
			env: { ...process.env, DATA_DIR: t.dir, BETTER_AUTH_SECRET: 'x'.repeat(32) },
			encoding: 'utf8',
			cwd: process.cwd()
		});
		expect(run.stderr).toBe('');
		expect(run.status).toBe(0);
		expect(run.stdout).toContain('anna\tanna\t');
		expect(run.stdout).not.toContain('@');
	}, 60_000);
});
