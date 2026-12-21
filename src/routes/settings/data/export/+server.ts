import { error } from '@sveltejs/kit';
import { getDb } from '#lib/server/app.ts';
import { exportBackup, exportMeals } from '#lib/server/export.ts';
import { householdIdOf } from '#lib/server/household.ts';
import type { RequestHandler } from './$types';

/** Downloads ?kind=meals (agent format, the default) or ?kind=backup (full backup). */
export const GET: RequestHandler = async ({ locals, url }) => {
	const kind = url.searchParams.get('kind') ?? 'meals';
	if (kind !== 'meals' && kind !== 'backup') error(400);
	const db = getDb();
	const householdId = householdIdOf(locals);
	const file =
		kind === 'backup'
			? await exportBackup(db, householdId, new Date())
			: await exportMeals(db, householdId);
	const name = `meal-inspo-${kind === 'backup' ? 'backup' : 'gerichte'}-${locals.today}.json`;
	return new Response(JSON.stringify(file, null, '\t'), {
		headers: {
			'content-type': 'application/json; charset=utf-8',
			'content-disposition': `attachment; filename="${name}"`,
			'cache-control': 'no-store'
		}
	});
};
