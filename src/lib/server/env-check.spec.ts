import { describe, expect, it } from 'vitest';
import { assertDevEnv, assertProductionEnv, productionEnvProblems } from './env-check';

const valid = {
	DATABASE_URL: 'postgres://app:secret@db:5432/meal_inspo',
	BETTER_AUTH_SECRET: 'x'.repeat(32),
	ORIGIN: 'https://meals.example.com'
};

describe('productionEnvProblems', () => {
	it('accepts a valid production env', () => {
		expect(productionEnvProblems(valid)).toEqual([]);
		expect(() => assertProductionEnv(valid)).not.toThrow();
	});

	it('rejects a secret shorter than 32 characters', () => {
		expect(() => assertProductionEnv({ ...valid, BETTER_AUTH_SECRET: 'x'.repeat(31) })).toThrow(
			/BETTER_AUTH_SECRET must be at least 32 characters/
		);
	});

	it('rejects a non-https ORIGIN except for localhost and 127.0.0.1', () => {
		expect(() => assertProductionEnv({ ...valid, ORIGIN: 'http://meals.example.com' })).toThrow(
			/ORIGIN must use https/
		);
		expect(productionEnvProblems({ ...valid, ORIGIN: 'http://localhost:4173' })).toEqual([]);
		expect(productionEnvProblems({ ...valid, ORIGIN: 'http://127.0.0.1:3000' })).toEqual([]);
		expect(productionEnvProblems({ ...valid, ORIGIN: 'not a url' })).toHaveLength(1);
	});

	it('requires a postgres DATABASE_URL and reports every problem at once', () => {
		expect(productionEnvProblems({})).toHaveLength(3);
		expect(() => assertProductionEnv({ ...valid, DATABASE_URL: '' })).toThrow(
			/DATABASE_URL must be set/
		);
		expect(productionEnvProblems({ ...valid, DATABASE_URL: 'postgresql://h/db' })).toEqual([]);
		expect(() => assertProductionEnv({ ...valid, DATABASE_URL: 'mysql://h/db' })).toThrow(
			/postgres:\/\/ scheme/
		);
	});

	it('needs only DATABASE_URL in dev', () => {
		expect(() => assertDevEnv({ DATABASE_URL: valid.DATABASE_URL })).not.toThrow();
		expect(() => assertDevEnv({})).toThrow(/DATABASE_URL must be set/);
	});
});
