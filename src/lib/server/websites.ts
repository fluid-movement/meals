// Website data access. Websites follow from the links of the meals; nothing else creates them. Every
// function takes (db, householdId, ...): householdId always comes from locals, and every query and
// write is scoped to it.
import { and, asc, countDistinct, eq, inArray, isNull } from 'drizzle-orm';
import type { Db } from './db/index';
import { meal, mealUrl, website } from './db/schema';
import type { ReadDb } from './db/write';

export type Website = typeof website.$inferSelect;
export type WebsiteListItem = Pick<Website, 'id' | 'host'> & {
	/** Active meals, as `listMeals` lists them for the website. */
	meal_count: number;
};

/** The website id of every host, creating what is missing. Call it inside `householdWrite`. */
export async function websiteIds(
	tx: Db,
	householdId: string,
	hosts: string[]
): Promise<Map<string, string>> {
	const wanted = [...new Set(hosts)];
	if (wanted.length === 0) return new Map();
	const columns = { host: website.host, id: website.id };
	const known = await tx
		.select(columns)
		.from(website)
		.where(and(eq(website.household_id, householdId), inArray(website.host, wanted)));
	const ids = new Map(known.map(({ host, id }) => [host, id]));
	const missing = wanted.filter((host) => !ids.has(host));
	if (missing.length > 0) {
		const created = await tx
			.insert(website)
			.values(missing.map((host) => ({ household_id: householdId, host })))
			.returning(columns);
		for (const { host, id } of created) ids.set(host, id);
	}
	return ids;
}

export async function getWebsite(
	db: ReadDb,
	householdId: string,
	id: string
): Promise<Website | undefined> {
	const [row] = await db
		.select()
		.from(website)
		.where(and(eq(website.id, id), eq(website.household_id, householdId)));
	return row;
}

/** The websites with at least one active meal, by host. A meal with two links to one counts once. */
export function listWebsites(db: ReadDb, householdId: string): Promise<WebsiteListItem[]> {
	return db
		.select({ id: website.id, host: website.host, meal_count: countDistinct(meal.id) })
		.from(website)
		.innerJoin(
			mealUrl,
			and(eq(mealUrl.website_id, website.id), eq(mealUrl.household_id, householdId))
		)
		.innerJoin(
			meal,
			and(
				eq(meal.id, mealUrl.meal_id),
				eq(meal.household_id, householdId),
				isNull(meal.archived_at)
			)
		)
		.where(eq(website.household_id, householdId))
		.groupBy(website.id)
		.orderBy(asc(website.host), asc(website.id));
}
