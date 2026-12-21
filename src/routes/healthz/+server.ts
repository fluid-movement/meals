import { text } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { getDb } from '#lib/server/app.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () => {
	try {
		getDb().get(sql`select 1`);
		return text('ok');
	} catch {
		return text('unavailable', { status: 503 });
	}
};
