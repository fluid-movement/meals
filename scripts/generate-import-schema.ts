// Writes static/meal-inspo.schema.json from the zod schema (the source of truth).
// Run with `pnpm schema:generate` after changing src/lib/import-export/schema.ts.
import { writeFileSync } from 'node:fs';
import { importFileJsonSchema } from '#lib/import-export/schema.ts';

const out = new URL('../static/meal-inspo.schema.json', import.meta.url);
writeFileSync(out, `${JSON.stringify(importFileJsonSchema(), null, '\t')}\n`);
console.log(`Wrote ${out.pathname}`);
