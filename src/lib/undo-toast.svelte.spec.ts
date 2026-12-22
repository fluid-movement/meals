// "Rückgängig" posts with fetch, so it reads the raw answers itself.
import { toast } from 'svelte-sonner';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { de } from '#lib/i18n/de.ts';
import { undoToast } from './undo-toast.ts';

const refresh = vi.hoisted(() => vi.fn(() => Promise.resolve()));
vi.mock('svelte-sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('$app/navigation', () => ({ invalidateAll: refresh }));
vi.mock('$app/forms', () => ({ deserialize: (text: string) => JSON.parse(text) as unknown }));

beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.unstubAllGlobals());

async function undoWith(answer: () => Promise<Response>) {
	vi.stubGlobal('fetch', vi.fn(answer));
	undoToast('Weg damit', '?/restore', { id: 'm1' });
	const options = vi.mocked(toast.success).mock.calls[0][1];
	(options!.action as unknown as { onClick: () => void }).onClick();
	await vi.waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1));
	return vi.mocked(toast.error).mock.calls[0][0];
}

it.each([
	['the server hook failed', JSON.stringify({ status: 500, message: 'x' }), 500],
	['a proxy answered with HTML', '<h1>Bad Gateway</h1>', 502],
	['the action failed', JSON.stringify({ type: 'error', error: { message: 'x' } }), 500]
])('names a server error and keeps the page when %s', async (_, body, status) => {
	expect(await undoWith(() => Promise.resolve(new Response(body, { status })))).toBe(
		de.errors.server
	);
	expect(refresh).not.toHaveBeenCalled();
});

it('names a network failure', async () => {
	expect(await undoWith(() => Promise.reject(new TypeError('Failed to fetch')))).toBe(
		de.errors.network
	);
});
