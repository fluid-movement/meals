import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { importFileJsonSchema, importFileSchema } from './schema';

describe('import file schema', () => {
	it('matches the checked-in JSON Schema (run `pnpm schema:generate` after changes)', () => {
		const published = JSON.parse(
			readFileSync(new URL('../../../static/meal-inspo.schema.json', import.meta.url), 'utf8')
		) as unknown;
		expect(published).toEqual(importFileJsonSchema());
	});

	it('accepts both fixture kinds and rejects non-http URLs', () => {
		for (const name of ['meals.json', 'backup.json']) {
			const file = JSON.parse(
				readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')
			) as unknown;
			expect(importFileSchema.safeParse(file).success).toBe(true);
		}
		const bad = {
			format: 'meal-inspo',
			version: 1,
			meals: [{ name: 'X', urls: ['javascript:alert(1)'] }]
		};
		expect(importFileSchema.safeParse(bad).success).toBe(false);
	});
});
