import { describe, expect, it } from 'vitest';
import { assertProductionEnv, productionEnvProblems } from './env-check';

const valid = {
	BETTER_AUTH_SECRET: 'x'.repeat(32),
	ORIGIN: 'https://meals.example.com',
	DATA_DIR: '/data'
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

	it('requires DATA_DIR and reports every problem at once', () => {
		expect(productionEnvProblems({})).toHaveLength(3);
		expect(() => assertProductionEnv({ ...valid, DATA_DIR: '' })).toThrow(/DATA_DIR must be set/);
	});
});
