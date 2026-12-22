import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleError } from './hooks.server';

afterEach(() => vi.restoreAllMocks());

describe('handleError', () => {
	type Input = Parameters<typeof handleError>[0];
	const report = (input: object) =>
		handleError({ ...input, event: { route: { id: null } } } as unknown as Input);

	it('logs a 500 but not a 404', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const notFound = { status: 404, message: 'Not Found' };
		expect(await report({ kind: 'framework', error: notFound })).toMatchObject({ status: 404 });
		expect(log).not.toHaveBeenCalled();

		expect(await report({ kind: 'unknown', error: new Error('boom') })).toMatchObject({
			status: 500
		});
		expect(log).toHaveBeenCalledExactlyOnceWith(
			'[error]',
			expect.objectContaining({ status: 500 })
		);
	});
});
