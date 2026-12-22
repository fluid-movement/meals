import { expect, it } from 'vitest';
import { HEALTH_TIMEOUT_MS, isHealthy } from './health';

it('is healthy when the ping resolves and unhealthy when it fails', async () => {
	expect(await isHealthy(() => Promise.resolve())).toBe(true);
	expect(await isHealthy(() => Promise.reject(new Error('down')))).toBe(false);
});

it('reports unavailable after about 3 s when the ping never settles', async () => {
	expect(HEALTH_TIMEOUT_MS).toBe(3000);
	const start = Date.now();
	expect(await isHealthy(() => new Promise(() => {}))).toBe(false);
	expect(Date.now() - start).toBeGreaterThanOrEqual(2900);
	expect(Date.now() - start).toBeLessThan(4500);
});
