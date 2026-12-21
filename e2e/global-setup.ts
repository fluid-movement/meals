import { migrateDatabase, resolveMigrationsFolder } from '../src/lib/server/db/migrate';
import { createAuth } from '../src/lib/server/auth';
import { createDb } from '../src/lib/server/db/index';
import { meal } from '../src/lib/server/db/schema';
import { createMeal } from '../src/lib/server/meals';
import { createPlannedItem } from '../src/lib/server/plan';
import { requestMeal } from '../src/lib/server/requests';
import { createCategory, createTag, setMealTags } from '../src/lib/server/tags';
import { seedUser } from '../src/lib/server/test/auth';
import { connectAdmin, dropDatabase, quoteIdent } from '../src/lib/server/test/pg';
import { mealSchema } from '../src/lib/meal-schema';
import { today } from '../src/lib/date';
import { and, eq } from 'drizzle-orm';
import {
	FIXTURE_CATEGORY,
	FIXTURE_HOUSEHOLD,
	FIXTURE_IDS_ENV,
	FIXTURE_MEALS,
	FIXTURE_PLANNED_MEAL,
	FIXTURE_PLANNED_SLOT,
	FIXTURE_REQUESTED_MEAL,
	FIXTURE_TAGS,
	type FixtureIds
} from './fixture';
import {
	E2E_DATABASE,
	E2E_DATABASE_URL,
	E2E_SECRET,
	E2E_SERVER_URL,
	E2E_TIMEZONE,
	E2E_USER
} from './user';

/**
 * Prepares the e2e database before the app starts (the webServer is a project server, which
 * Playwright starts after global setup): drops and recreates it, applies the migrations and seeds
 * the shared fixture (e2e/fixture.ts). Independent of the Vitest template database.
 */
export default async function globalSetup() {
	const admin = await connectAdmin(E2E_SERVER_URL);
	try {
		await dropDatabase(admin, E2E_DATABASE);
		await admin.query(`create database ${quoteIdent(E2E_DATABASE)}`);
	} finally {
		await admin.end();
	}
	await migrateDatabase(E2E_DATABASE_URL, resolveMigrationsFolder());

	const db = createDb(E2E_DATABASE_URL, { max: 2 });
	try {
		const auth = createAuth(db, { baseURL: 'http://localhost:4173', secret: E2E_SECRET });
		const { user, householdId } = await seedUser(auth, db, {
			...E2E_USER,
			householdName: FIXTURE_HOUSEHOLD
		});
		const category = await createCategory(db, householdId, FIXTURE_CATEGORY);
		const tags: Record<string, string> = {};
		for (const t of FIXTURE_TAGS) {
			const created = await createTag(db, householdId, t.name, t.category ? category!.id : null);
			tags[t.name] = created!.id;
		}
		const meals: Record<string, string> = {};
		for (const m of FIXTURE_MEALS) {
			const input = mealSchema.parse({
				name: m.name,
				effort: m.effort,
				prep_minutes: m.prep_minutes,
				cook_minutes: m.cook_minutes
			});
			const id = await createMeal(db, householdId, input);
			await setMealTags(
				db,
				householdId,
				id,
				m.tags.map((name) => tags[name])
			);
			if (m.liked) {
				await db
					.update(meal)
					.set({ liked: true })
					.where(and(eq(meal.id, id), eq(meal.household_id, householdId)));
			}
			meals[m.name] = id;
		}
		const requested = await requestMeal(db, householdId, meals[FIXTURE_REQUESTED_MEAL], user.id);
		if (requested !== 'created') throw new Error(`fixture request: ${requested}`);
		const plannedDate = today(E2E_TIMEZONE);
		const planned = await createPlannedItem(db, householdId, {
			date: plannedDate,
			slot: FIXTURE_PLANNED_SLOT,
			meal_id: meals[FIXTURE_PLANNED_MEAL]
		});
		if (!planned.ok) throw new Error(`fixture plan: ${planned.reason}`);

		const { rows } = await db.$client.query<{ id: string }>(
			'select id from requested_meal where household_id = $1',
			[householdId]
		);
		const ids: FixtureIds = {
			householdId,
			userId: user.id,
			meals,
			tags,
			categoryId: category!.id,
			requestId: rows[0].id,
			plannedItemId: planned.id,
			plannedDate
		};
		// Workers start after global setup and inherit the env.
		process.env[FIXTURE_IDS_ENV] = JSON.stringify(ids);
	} finally {
		await db.$client.end();
	}
}
