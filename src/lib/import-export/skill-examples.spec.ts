import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { agentFileSchema, importFileSchema } from './schema';

const root = new URL('../../../skills/meal-import/', import.meta.url);
const examples = readdirSync(new URL('examples/', root)).filter((f) => f.endsWith('.json'));

describe('meal-import skill', () => {
	it('ships examples', () => {
		expect(examples.length).toBeGreaterThanOrEqual(2);
	});

	it.each(examples)('example %s is a valid agent-format import file', (file) => {
		const data = JSON.parse(readFileSync(new URL(`examples/${file}`, root), 'utf8')) as unknown;
		expect(importFileSchema.safeParse(data).success).toBe(true);
		expect(agentFileSchema.safeParse(data).success).toBe(true);
	});

	it('ships the same schema as static/meal-inspo.schema.json (run `pnpm schema:generate`)', () => {
		const read = (url: URL) => JSON.parse(readFileSync(url, 'utf8')) as unknown;
		expect(read(new URL('schema.json', root))).toEqual(
			read(new URL('../../static/meal-inspo.schema.json', root))
		);
	});
});
