import type { Auth } from '../auth';
import type { Db } from '../db/index';
import { household } from '../db/schema';
import { normalizeUsername, placeholderAddress } from '../username';

export type SeedUser = { username: string; password: string; name: string; householdName?: string };

/**
 * Creates a household and a credential user in it, the way the CLI does: through Better Auth's
 * internal adapter, since sign-up is disabled over HTTP. Used by tests and the e2e global setup.
 */
export async function seedUser(auth: Auth, db: Db, input: SeedUser) {
	const [home] = db
		.insert(household)
		.values({ name: input.householdName ?? 'Test household' })
		.returning()
		.all();
	const ctx = await auth.$context;
	const username = normalizeUsername(input.username);
	const user = await ctx.internalAdapter.createUser(
		{
			username,
			email: placeholderAddress(username),
			name: input.name,
			emailVerified: true,
			household_id: home.id
		},
		{ method: 'admin' }
	);
	await ctx.internalAdapter.linkAccount({
		userId: user.id,
		providerId: 'credential',
		accountId: user.id,
		password: await ctx.password.hash(input.password)
	});
	return { user, householdId: home.id };
}
