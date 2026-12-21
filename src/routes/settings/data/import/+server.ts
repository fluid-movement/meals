import { json } from '@sveltejs/kit';
import { de } from '#lib/i18n/de.ts';
import { MAX_IMPORT_BYTES } from '#lib/import-export/schema.ts';
import { getDb } from '#lib/server/app.ts';
import { householdIdOf } from '#lib/server/household.ts';
import { isImportMode, refusedImport, runImport } from '#lib/server/import.ts';
import type { RequestHandler } from './$types';

/** Reads the body, giving up as soon as it exceeds the limit. Undefined when too large. */
async function readLimited(request: Request, limit: number): Promise<Uint8Array | undefined> {
	if (!request.body) return new Uint8Array();
	const reader = request.body.getReader();
	const chunks: Uint8Array[] = [];
	let size = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		size += value.byteLength;
		if (size > limit) {
			await reader.cancel();
			return undefined;
		}
		chunks.push(value);
	}
	const out = new Uint8Array(size);
	let offset = 0;
	for (const chunk of chunks) {
		out.set(chunk, offset);
		offset += chunk.byteLength;
	}
	return out;
}

/**
 * The raw JSON file is the request body. ?mode=skip|merge|overwrite, ?dry=0 applies (default is
 * a dry run). Always answers with an ImportReport; nothing is written unless report.applied.
 */
export const POST: RequestHandler = async ({ locals, request, url }) => {
	const householdId = householdIdOf(locals);
	const mode = url.searchParams.get('mode') ?? 'skip';
	const dryRun = url.searchParams.get('dry') !== '0';
	if (!isImportMode(mode))
		return json(refusedImport(de.data.errors.mode, 'skip', dryRun), { status: 400 });

	const declared = Number(request.headers.get('content-length'));
	if (declared > MAX_IMPORT_BYTES) {
		return json(refusedImport(de.data.errors.tooLarge, mode, dryRun), { status: 413 });
	}
	// adapter-node's BODY_SIZE_LIMIT (Dockerfile) sits above this cap, so this check decides.
	const body = await readLimited(request, MAX_IMPORT_BYTES);
	if (!body) return json(refusedImport(de.data.errors.tooLarge, mode, dryRun), { status: 413 });
	return json(await runImport(getDb(), householdId, body, { mode, dryRun }));
};
