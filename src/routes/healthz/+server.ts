import { text } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { getDb } from '#lib/server/app.ts';
import { isHealthy } from '#lib/server/health.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () =>
	(await isHealthy(async () => getDb().execute(sql`select 1`)))
		? text('ok')
		: text('unavailable', { status: 503 });
