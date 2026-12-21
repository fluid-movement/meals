// Writes static/meal-inspo.schema.json from the zod schema (the source of truth).
// Also copies it to skills/meal-import/schema.json so the agent skill stays in sync.
// Run with `pnpm schema:generate` after changing src/lib/import-export/schema.ts.
import { writeFileSync } from 'node:fs';
import { importFileJsonSchema } from '#lib/import-export/schema.ts';

const json = `${JSON.stringify(importFileJsonSchema(), null, '\t')}\n`;
for (const path of ['../static/meal-inspo.schema.json', '../skills/meal-import/schema.json']) {
	const out = new URL(path, import.meta.url);
	writeFileSync(out, json);
	console.log(`Wrote ${out.pathname}`);
}
