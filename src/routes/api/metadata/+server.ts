import { json } from '@sveltejs/kit';
import { getDb } from '#lib/server/app.ts';
import { householdIdOf } from '#lib/server/household.ts';
import { suggestedTags } from '#lib/server/metadata-tags.ts';
import { fetchMetadata } from '#lib/server/metadata.ts';
import type { RequestHandler } from './$types';

/**
 * Prefill data for the new-meal form. Body: { url }. Always answers 200 with { ok: false } when
 * the page cannot be read, so the form simply keeps the bare URL.
 */
export const POST: RequestHandler = async ({ locals, request }) => {
	const householdId = householdIdOf(locals);
	let url: unknown;
	try {
		({ url } = (await request.json()) as { url?: unknown });
	} catch {
		return json({ ok: false, reason: 'invalid_url' }, { status: 400 });
	}
	if (typeof url !== 'string' || url.length > 2048) {
		return json({ ok: false, reason: 'invalid_url' }, { status: 400 });
	}
	const result = await fetchMetadata(url);
	if (!result.ok) return json(result);
	const { tags, ...metadata } = result.metadata;
	return json({
		ok: true,
		metadata: { ...metadata, suggestions: await suggestedTags(getDb(), householdId, tags) }
	});
};
