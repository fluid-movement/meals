import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { createAuth, MAX_PASSWORD_LENGTH, type Auth } from '../lib/server/auth';
import {
	account,
	household,
	meal,
	plannedItem,
	requestedMeal,
	session,
	user
} from '../lib/server/db/schema';
import { householdWrite } from '../lib/server/db/write';
import { useTestDb } from '../lib/server/test/db';
import {
	connectAdmin,
	databaseUrl,
	dropDatabase,
	quoteIdent,
	randomSuffix,
	testServerUrl
} from '../lib/server/test/pg';
import { signInViaHandler } from '../lib/server/sign-in';
import {
	assertPassword,
	CliError,
	createUser,
	deleteUser,
	linkUser,
	listUsers,
	resetPassword
} from './commands';
import { assignHousehold } from './households';
import { openExistingDb } from './open-db';

const PASSWORD = 'correct horse battery';
const t = useTestDb();
let auth: Auth;

beforeEach(() => {
	auth = createAuth(t.db, { secret: 'x'.repeat(32) });
});

const ctx = () => ({ db: t.db, auth });

async function addUser(username: string, householdName?: string) {
	return createUser(ctx(), { username, password: PASSWORD, household: householdName });
}

async function addSession(userId: string, token: string) {
	await t.db.insert(session).values({
		id: token,
		token,
		userId,
		expiresAt: new Date(Date.now() + 1e6),
		updatedAt: new Date()
	});
}

function sessionsOf(userId: string) {
	return t.db.select().from(session).where(eq(session.userId, userId));
}

async function referenceRows(householdId: string, userId: string) {
	const [m] = await t.db
		.insert(meal)
		.values({ household_id: householdId, name: 'Soup', name_normalized: 'soup' })
		.returning();
	await t.db.insert(plannedItem).values({
		household_id: householdId,
		date: '2026-12-21',
		slot: 'dinner',
		meal_id: m.id,
		cook_user_id: userId
	});
	await t.db
		.insert(requestedMeal)
		.values({ household_id: householdId, meal_id: m.id, requested_by: userId });
}

describe('create and usernames', () => {
	it('stores the username lowercased and defaults the display name to it', async () => {
		await createUser(ctx(), { username: '  Anna.B ', password: PASSWORD });
		await createUser(ctx(), { username: 'ben', name: ' Ben ', password: PASSWORD });
		expect((await listUsers(t.db)).map(({ username, name }) => ({ username, name }))).toEqual([
			{ username: 'anna.b', name: 'anna.b' },
			{ username: 'ben', name: 'Ben' }
		]);
	});

	it('rejects a duplicate username in any case', async () => {
		await addUser('anna');
		await expect(addUser('ANNA')).rejects.toThrow(/already exists/);
		expect(await listUsers(t.db)).toHaveLength(1);
	});

	it.each(['', '  ', 'ab', 'a'.repeat(33), 'anna b', 'anna@home', 'änna'])(
		'rejects the invalid username %j',
		async (username) => {
			await expect(addUser(username)).rejects.toThrow(CliError);
			expect(await listUsers(t.db)).toHaveLength(0);
		}
	);

	it('accepts letters, digits, underscore, dot and hyphen up to 32 characters', async () => {
		await addUser('a_b.c-1');
		await addUser('x'.repeat(32));
		expect(await listUsers(t.db)).toHaveLength(2);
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
		expect(await t.db.select().from(household)).toHaveLength(1);
	});

	it('requires --household when several exist and resolves by name or id', async () => {
		const a = await addUser('anna', 'One');
		await t.db.insert(household).values({ name: 'Two' });
		await expect(assignHousehold(t.db)).rejects.toThrow(/--household/);
		expect((await assignHousehold(t.db, 'One')).id).toBe(a.householdId);
		expect((await assignHousehold(t.db, a.householdId)).id).toBe(a.householdId);
		await expect(assignHousehold(t.db, 'Nope')).rejects.toThrow(/Unknown household/);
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

	it('accepts 128 characters and refuses 129, like Better Auth', async () => {
		expect(MAX_PASSWORD_LENGTH).toBe(128);
		expect((await auth.$context).password.config.maxPasswordLength).toBe(MAX_PASSWORD_LENGTH);
		expect(() => assertPassword('a'.repeat(128))).not.toThrow();
		expect(() => assertPassword('a'.repeat(129))).toThrow(/at most 128 characters/);
	});

	it("reset-password sets a hash that verifies and deletes only that user's sessions", async () => {
		const a = await addUser('anna');
		const b = await addUser('ben');
		await addSession(a.userId, 'ta');
		await addSession(b.userId, 'tb');
		await resetPassword(ctx(), 'ANNA', 'another long password');
		expect(await sessionsOf(a.userId)).toHaveLength(0);
		expect(await sessionsOf(b.userId)).toHaveLength(1);
		const c = await auth.$context;
		const found = await c.internalAdapter.findAccounts(a.userId);
		expect(
			await c.password.verify({ hash: found[0].password!, password: 'another long password' })
		).toBe(true);
	});
});

describe('reset-password without a credential account', () => {
	it('creates the account, so the login works again', async () => {
		const a = await addUser('anna');
		await t.db.delete(account).where(eq(account.userId, a.userId));
		await resetPassword(ctx(), 'anna', 'another long password');
		const response = await signInViaHandler(
			auth,
			new Request('http://localhost/login', { method: 'POST' }),
			{ username: 'anna', password: 'another long password' }
		);
		expect(response.status).toBe(200);
		// A second reset updates that account instead of adding another one.
		await resetPassword(ctx(), 'anna', PASSWORD);
		expect(await t.db.select().from(account)).toHaveLength(1);
	});
});

describe('delete', () => {
	it('requires --confirm', async () => {
		await addUser('anna');
		await expect(deleteUser(ctx(), 'anna', false)).rejects.toThrow(/--confirm/);
		expect(await listUsers(t.db)).toHaveLength(1);
	});

	it('nulls references, keeps planned items and the household', async () => {
		const a = await addUser('anna');
		await referenceRows(a.householdId, a.userId);
		await addSession(a.userId, 'ta');
		await deleteUser(ctx(), 'anna', true);
		expect(await listUsers(t.db)).toHaveLength(0);
		expect(await t.db.select().from(session)).toHaveLength(0);
		const items = await t.db.select().from(plannedItem);
		expect(items).toHaveLength(1);
		expect(items[0].cook_user_id).toBeNull();
		const wishes = await t.db.select().from(requestedMeal);
		expect(wishes).toHaveLength(1);
		expect(wishes[0].requested_by).toBeNull();
		expect(await t.db.select().from(household)).toHaveLength(1);
	});
});

describe('link', () => {
	it('moves only the user, nulls old references and deletes sessions', async () => {
		const a = await addUser('anna', 'One');
		const [other] = await t.db.insert(household).values({ name: 'Two' }).returning();
		await referenceRows(a.householdId, a.userId);
		await addSession(a.userId, 'ta');
		await linkUser(ctx(), 'Anna', other.id);
		const [moved] = await t.db.select().from(user).where(eq(user.id, a.userId));
		expect(moved.household_id).toBe(other.id);
		expect(await sessionsOf(a.userId)).toHaveLength(0);
		const items = await t.db.select().from(plannedItem);
		expect(items).toHaveLength(1);
		expect(items[0]).toMatchObject({ household_id: a.householdId, cook_user_id: null });
		const wishes = await t.db.select().from(requestedMeal);
		expect(wishes).toHaveLength(1);
		expect(wishes[0]).toMatchObject({ household_id: a.householdId, requested_by: null });
	});
});

it.each(['delete', 'link'])(
	"%s waits for a running write to the user's household",
	async (what) => {
		const a = await addUser('anna', 'One');
		const [other] = await t.db.insert(household).values({ name: 'Two' }).returning();
		const done: string[] = [];
		let command: Promise<unknown> | undefined;
		await householdWrite(t.db, a.householdId, async () => {
			const run =
				what === 'delete' ? deleteUser(ctx(), 'anna', true) : linkUser(ctx(), 'anna', other.id);
			command = run.then(() => done.push(what));
			await new Promise((resolve) => setTimeout(resolve, 200));
			done.push('write');
		});
		await command;
		expect(done).toEqual(['write', what]);
	}
);

describe('opening the database', () => {
	it('errors when DATABASE_URL is not set', async () => {
		await expect(openExistingDb(undefined)).rejects.toThrow(CliError);
		await expect(openExistingDb(undefined)).rejects.toThrow(/DATABASE_URL/);
	});

	it('errors on an unreachable server without leaking the password', async () => {
		const error = await openExistingDb('postgres://x:s3cretpw@127.0.0.1:1/nowhere').catch(
			(e: Error) => e
		);
		expect(error).toBeInstanceOf(CliError);
		const { message } = error as Error;
		expect(message).toContain('Cannot connect');
		expect(message).toContain('pnpm db:up');
		expect(message).not.toContain('s3cretpw');
	});

	it('errors on an unmigrated database', async () => {
		const name = `mi_cli_${randomSuffix()}`;
		const admin = await connectAdmin();
		try {
			await admin.query(`create database ${quoteIdent(name)}`);
			await expect(openExistingDb(databaseUrl(testServerUrl(), name))).rejects.toThrow(
				/not migrated/
			);
		} finally {
			try {
				await dropDatabase(admin, name);
			} finally {
				await admin.end();
			}
		}
	}, 30_000);

	it('opens a migrated database', async () => {
		const db = await openExistingDb(t.url);
		expect(db).toBeDefined();
		await db.$client.end();
	});
});

describe('bundle', () => {
	it('builds and runs `user list` against a migrated temp DB', async () => {
		await addUser('anna');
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
			env: { ...process.env, DATABASE_URL: t.url, BETTER_AUTH_SECRET: 'x'.repeat(32) },
			encoding: 'utf8',
			cwd: process.cwd()
		});
		expect(run.stderr).toBe('');
		expect(run.status).toBe(0);
		expect(run.stdout).toContain('anna\tanna\t');
		expect(run.stdout).not.toContain('@');
	}, 60_000);
});
