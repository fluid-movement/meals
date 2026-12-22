import { inspect } from 'node:util';
import { sql } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleError } from '../../hooks.server';
import { createAuth } from './auth';
import { signInViaHandler } from './sign-in';
import { redactError, redactValue } from './redact';
import { seedUser } from './test/auth';
import { useTestDb } from './test/db';

const t = useTestDb();
const MARKER = 'SECRET-MARKER-4711';

afterEach(() => vi.restoreAllMocks());

/** Everything written to the console, as the server log would show it. */
function captureLog() {
	const lines: string[] = [];
	for (const method of ['log', 'warn', 'error'] as const) {
		vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
			lines.push(
				args.map((a) => (typeof a === 'string' ? a : inspect(a, { depth: 10 }))).join(' ')
			);
		});
	}
	return () => lines.join('\n');
}

const failure = (query: Promise<unknown>) =>
	query.then(
		() => {
			throw new Error('expected the query to fail');
		},
		(error: unknown) => error as Error
	);

/** 22P02: the Postgres message quotes the value. */
const dataError = () => failure(t.db.execute(sql`select ${MARKER}::int`));

/** 23505: `detail` quotes the value. */
async function uniqueError() {
	const insert = () =>
		t.db.execute(sql`insert into household (id, name) values (${MARKER}, ${MARKER})`);
	await insert();
	return failure(insert());
}

function logViaHandleError(error: unknown) {
	void handleError({
		kind: 'unknown',
		error,
		event: { route: { id: '/plan' } }
	} as unknown as Parameters<typeof handleError>[0]);
}

describe('redaction', () => {
	it.each([
		['data error', dataError, '22P02'],
		['constraint violation', uniqueError, '23505']
	])('handleError logs SQL and code of a %s, never the values', async (_, make, code) => {
		const error = await make();
		expect(error.message).toContain(MARKER);
		const log = captureLog();
		logViaHandleError(error);
		logViaHandleError(new Error('wrapped', { cause: error }));
		logViaHandleError(new Error(`copied: ${error.message}`, { cause: error }));
		expect(log()).not.toContain(MARKER);
		expect(log()).not.toContain('params:');
		expect(log()).toMatch(/select \$1|insert into household/);
		expect(log()).toContain(code);
		expect(log()).toContain('wrapped');
	});

	it('keeps stack frames, the constraint and the messages that cannot quote a value', async () => {
		const redacted = redactError(await uniqueError());
		expect(redacted.stack).toMatch(/^\s+at /);
		expect(redacted.cause).toMatchObject({ code: '23505', table: 'household' });
		expect(redacted.cause?.constraint).toBeTruthy();
		const missing = redactError(await failure(t.db.execute(sql`select * from nowhere`)));
		expect(missing.cause?.message).toContain('nowhere');
		expect(redactError(new Error('connect ECONNREFUSED')).stack).toContain('ECONNREFUSED');
	});

	it('drops the stack when the message cannot be located in it', async () => {
		const error = await dataError();
		error.stack = `Error: something else\n    at ${MARKER}`;
		expect(inspect(redactError(error))).not.toContain(MARKER);
	});

	it('redacts errors and strings nested in logger arguments', async () => {
		const error = await dataError();
		const out = inspect(redactValue([error.message, { error }]), { depth: 10 });
		expect(out).not.toContain(MARKER);
		expect(out).toContain('22P02');
	});

	it('Better Auth logs a failed session query without the token', async () => {
		const auth = createAuth(t.db, { baseURL: 'http://localhost', secret: 'x'.repeat(32) });
		await seedUser(auth, t.db, { username: 'anna', password: 'correct horse battery', name: 'A' });
		const signIn = await signInViaHandler(auth, new Request('http://localhost/login'), {
			username: 'anna',
			password: 'correct horse battery'
		});
		const cookie = signIn.headers
			.getSetCookie()
			.map((c) => c.split(';')[0])
			.join('; ');
		const { rows } = await t.db.$client.query<{ token: string }>('select token from session');
		const log = captureLog();
		await t.db.$client.query('alter table session rename to session_away');
		try {
			await auth.handler(
				new Request('http://localhost/api/auth/get-session', { headers: { cookie } })
			);
		} finally {
			await t.db.$client.query('alter table session_away rename to session');
		}
		expect(log()).toContain('[Better Auth]');
		expect(log()).toContain('from "session"');
		expect(log()).toContain('42P01');
		expect(log()).not.toContain(rows[0].token);
		expect(log()).not.toContain('params:');
	});
});
