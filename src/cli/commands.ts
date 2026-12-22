import { eq } from 'drizzle-orm';
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, type Auth } from '../lib/server/auth';
import type { Db } from '../lib/server/db/index';
import { household, plannedItem, requestedMeal, user } from '../lib/server/db/schema';
import { lockPlan } from '../lib/server/locks';
import {
	isValidUsername,
	normalizeUsername as normalize,
	placeholderAddress,
	USERNAME_MAX_LENGTH,
	USERNAME_MIN_LENGTH
} from '../lib/server/username';
import { assignHousehold, findHouseholdById } from './households';

export class CliError extends Error {}

export function assertPassword(password: string): void {
	if (password.length < MIN_PASSWORD_LENGTH) {
		throw new CliError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
	}
	if (password.length > MAX_PASSWORD_LENGTH) {
		throw new CliError(`Password must be at most ${MAX_PASSWORD_LENGTH} characters long.`);
	}
}

/** Trims and lowercases the <username> argument and checks the username rules. */
export function normalizeUsername(input: string | undefined): string {
	if (!input?.trim()) throw new CliError('A <username> is required.');
	const value = normalize(input);
	if (!isValidUsername(value)) {
		throw new CliError(
			`Invalid username "${input}": use ${USERNAME_MIN_LENGTH}-${USERNAME_MAX_LENGTH} characters, only letters, digits, "_", "." or "-".`
		);
	}
	return value;
}

async function findByUsername(db: Db, username: string) {
	const [row] = await db.select({ id: user.id }).from(user).where(eq(user.username, username));
	return row;
}

async function requireUser(db: Db, username: string) {
	const found = await findByUsername(db, username);
	if (!found) throw new CliError(`No user named ${username}.`);
	return found;
}

export async function createUser(
	{ db, auth }: { db: Db; auth: Auth },
	input: { username: string; name?: string; household?: string; password: string }
) {
	const username = normalizeUsername(input.username);
	assertPassword(input.password);
	const ctx = await auth.$context;
	if (await findByUsername(db, username)) {
		throw new CliError(`A user named ${username} already exists.`);
	}
	const home = await assignHousehold(db, input.household);
	const created = await ctx.internalAdapter.createUser(
		{
			username,
			// Better Auth core requires these columns; the value is synthetic and never shown.
			email: placeholderAddress(username),
			name: input.name?.trim() || username,
			emailVerified: true,
			household_id: home.id
		},
		{ method: 'admin' }
	);
	await ctx.internalAdapter.linkAccount({
		userId: created.id,
		providerId: 'credential',
		accountId: created.id,
		password: await ctx.password.hash(input.password)
	});
	return { userId: created.id, householdId: home.id, householdCreated: home.created };
}

export function listUsers(db: Db) {
	return db
		.select({
			username: user.username,
			name: user.name,
			householdId: user.household_id,
			household: household.name
		})
		.from(user)
		.innerJoin(household, eq(household.id, user.household_id))
		.orderBy(user.username);
}

/** Sets the password and signs the user out; creates the credential account if it is missing. */
export async function resetPassword(
	{ db, auth }: { db: Db; auth: Auth },
	usernameInput: string,
	password: string
) {
	const username = normalizeUsername(usernameInput);
	assertPassword(password);
	const ctx = await auth.$context;
	const found = await requireUser(db, username);
	const hash = await ctx.password.hash(password);
	if (await ctx.internalAdapter.findCredentialAccount(found.id)) {
		await ctx.internalAdapter.updatePassword(found.id, hash);
	} else {
		await ctx.internalAdapter.linkAccount({
			userId: found.id,
			providerId: 'credential',
			accountId: found.id,
			password: hash
		});
	}
	await ctx.internalAdapter.deleteUserSessions(found.id);
}

/** Deletes the user, sessions and accounts. FK SET NULL clears cook_user_id / requested_by. */
export async function deleteUser(
	{ db, auth }: { db: Db; auth: Auth },
	usernameInput: string,
	confirm: boolean
) {
	const username = normalizeUsername(usernameInput);
	if (!confirm) throw new CliError('Refusing to delete a user without --confirm.');
	const found = await requireUser(db, username);
	// The FK's SET NULL would update planned_item rows without the plan lock: clear them first.
	await db.transaction(async (tx) => {
		const [current] = await tx
			.select({ h: user.household_id })
			.from(user)
			.where(eq(user.id, found.id));
		if (!current) return;
		await lockPlan(tx, current.h);
		await tx
			.update(plannedItem)
			.set({ cook_user_id: null })
			.where(eq(plannedItem.cook_user_id, found.id));
	});
	await (await auth.$context).internalAdapter.deleteUser(found.id);
}

/**
 * Moves only the user to another household. Their data stays with the old household; references
 * to them there are nulled and their sessions are deleted.
 */
export async function linkUser(
	{ db, auth }: { db: Db; auth: Auth },
	usernameInput: string,
	householdId: string | undefined
) {
	const username = normalizeUsername(usernameInput);
	if (!householdId) throw new CliError('--household <id> is required.');
	if (!(await findHouseholdById(db, householdId)))
		throw new CliError(`No household with id ${householdId}.`);
	const found = await requireUser(db, username);
	const [current] = await db
		.select({ h: user.household_id })
		.from(user)
		.where(eq(user.id, found.id));
	if (current?.h === householdId) {
		throw new CliError(`${username} is already in household ${householdId}.`);
	}
	const ctx = await auth.$context;
	await db.transaction(async (tx) => {
		if (current) await lockPlan(tx, current.h);
		await tx
			.update(plannedItem)
			.set({ cook_user_id: null })
			.where(eq(plannedItem.cook_user_id, found.id));
		await tx
			.update(requestedMeal)
			.set({ requested_by: null })
			.where(eq(requestedMeal.requested_by, found.id));
		await tx.update(user).set({ household_id: householdId }).where(eq(user.id, found.id));
	});
	await ctx.internalAdapter.deleteUserSessions(found.id);
}
