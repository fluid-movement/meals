import { eq } from 'drizzle-orm';
import { MIN_PASSWORD_LENGTH, type Auth } from '../lib/server/auth';
import type { Db } from '../lib/server/db/index';
import { household, plannedItem, requestedMeal, user } from '../lib/server/db/schema';
import { assignHousehold, findHouseholdById } from './households';

export class CliError extends Error {}

export function assertPassword(password: string): void {
	if (password.length < MIN_PASSWORD_LENGTH) {
		throw new CliError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
	}
}

export function normalizeEmail(email: string | undefined): string {
	const value = email?.trim().toLowerCase();
	if (!value || !value.includes('@')) throw new CliError('A valid <email> is required.');
	return value;
}

async function requireUser(auth: Auth, email: string) {
	const found = await (await auth.$context).internalAdapter.findUserByEmail(email);
	if (!found) throw new CliError(`No user with email ${email}.`);
	return found.user;
}

export async function createUser(
	{ db, auth }: { db: Db; auth: Auth },
	input: { email: string; name?: string; household?: string; password: string }
) {
	const email = normalizeEmail(input.email);
	assertPassword(input.password);
	const ctx = await auth.$context;
	if (await ctx.internalAdapter.findUserByEmail(email)) {
		throw new CliError(`A user with email ${email} already exists.`);
	}
	const home = assignHousehold(db, input.household);
	const created = await ctx.internalAdapter.createUser(
		{
			email,
			name: input.name?.trim() || email.split('@')[0],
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
			email: user.email,
			name: user.name,
			householdId: user.household_id,
			household: household.name
		})
		.from(user)
		.innerJoin(household, eq(household.id, user.household_id))
		.orderBy(user.email)
		.all();
}

export async function resetPassword(
	{ auth }: { auth: Auth },
	emailInput: string,
	password: string
) {
	const email = normalizeEmail(emailInput);
	assertPassword(password);
	const ctx = await auth.$context;
	const found = await requireUser(auth, email);
	await ctx.internalAdapter.updatePassword(found.id, await ctx.password.hash(password));
	await ctx.internalAdapter.deleteUserSessions(found.id);
}

/** Deletes the user, sessions and accounts. FK SET NULL clears cook_user_id / requested_by. */
export async function deleteUser({ auth }: { auth: Auth }, emailInput: string, confirm: boolean) {
	const email = normalizeEmail(emailInput);
	if (!confirm) throw new CliError('Refusing to delete a user without --confirm.');
	const found = await requireUser(auth, email);
	await (await auth.$context).internalAdapter.deleteUser(found.id);
}

/**
 * Moves only the user to another household. Their data stays with the old household; references
 * to them there are nulled and their sessions are deleted.
 */
export async function linkUser(
	{ db, auth }: { db: Db; auth: Auth },
	emailInput: string,
	householdId: string | undefined
) {
	const email = normalizeEmail(emailInput);
	if (!householdId) throw new CliError('--household <id> is required.');
	if (!findHouseholdById(db, householdId))
		throw new CliError(`No household with id ${householdId}.`);
	const found = await requireUser(auth, email);
	const current = db.select({ h: user.household_id }).from(user).where(eq(user.id, found.id)).get();
	if (current?.h === householdId) {
		throw new CliError(`${email} is already in household ${householdId}.`);
	}
	const ctx = await auth.$context;
	db.transaction((tx) => {
		tx.update(plannedItem)
			.set({ cook_user_id: null })
			.where(eq(plannedItem.cook_user_id, found.id))
			.run();
		tx.update(requestedMeal)
			.set({ requested_by: null })
			.where(eq(requestedMeal.requested_by, found.id))
			.run();
		tx.update(user).set({ household_id: householdId }).where(eq(user.id, found.id)).run();
	});
	await ctx.internalAdapter.deleteUserSessions(found.id);
}
