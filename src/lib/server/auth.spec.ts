import { isRedirect } from '@sveltejs/kit';
import type { RequestEvent } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAuth, type Auth } from './auth';
import { createAuthHandle } from './auth-handle';
import { shareTarget } from '../share';
import { RETURN_TO_PARAM, safeReturnTo } from './return-to';
import { household, session, user } from './db/schema';
import { signInViaHandler } from './sign-in';
import { seedUser } from './test/auth';
import { createTestDb, type TestDb } from './test/db';
import { placeholderAddress } from './username';

const ORIGIN = 'http://localhost';
const USERNAME = 'anna';
const PASSWORD = 'correct horse battery';

let t: TestDb;
let auth: Auth;
let userId: string;
let householdId: string;

// Better Auth's memory rate-limit store is module-global, so every request gets its own IP.
let ipCounter = 0;
const nextIp = () => `10.0.${Math.floor(++ipCounter / 250)}.${ipCounter % 250}`;

beforeEach(async () => {
	t = createTestDb();
	auth = createAuth(t.db, { baseURL: ORIGIN, secret: 'x'.repeat(32) });
	({
		user: { id: userId },
		householdId
	} = await seedUser(auth, t.db, {
		username: USERNAME,
		password: PASSWORD,
		name: 'Anna'
	}));
});
afterEach(() => t.cleanup());

function signIn(password = PASSWORD, ip = nextIp(), username = USERNAME) {
	const incoming = new Request(`${ORIGIN}/login`, { method: 'POST', headers: { 'x-real-ip': ip } });
	return signInViaHandler(auth, incoming, { username, password });
}

/** Signs in and returns the Cookie header value for the session. */
async function sessionCookie(): Promise<string> {
	const response = await signIn();
	expect(response.status).toBe(200);
	return response.headers
		.getSetCookie()
		.map((c) => c.split(';')[0])
		.join('; ');
}

/** Runs the auth hook for `path`; returns the response, or the redirect location it threw. */
async function hook(path: string, init: RequestInit = {}) {
	const url = new URL(path, ORIGIN);
	const request = new Request(url, init);
	const event = { url, request, locals: {} } as unknown as RequestEvent;
	try {
		const response = await createAuthHandle(() => auth)({
			event,
			resolve: () => Promise.resolve(new Response('page'))
		});
		return { response, locals: event.locals };
	} catch (e) {
		if (isRedirect(e)) return { redirect: e.location };
		throw e;
	}
}

function authPost(path: string, body: unknown, cookie?: string) {
	const headers: Record<string, string> = {
		'content-type': 'application/json',
		origin: ORIGIN,
		'x-real-ip': nextIp()
	};
	if (cookie) headers.cookie = cookie;
	return { method: 'POST', headers, body: JSON.stringify(body) } satisfies RequestInit;
}

describe('createAuth', () => {
	it('declares household_id as server-only', () => {
		const field = auth.options.user?.additionalFields?.household_id;
		expect(field).toMatchObject({ type: 'string', required: true, input: false });
	});
});

describe('sign-in through the HTTP handler', () => {
	it('accepts the right password and creates a 30-day session', async () => {
		const response = await signIn();
		expect(response.status).toBe(200);
		const [row] = t.db.select().from(session).where(eq(session.userId, userId)).all();
		const days = (row.expiresAt.getTime() - Date.now()) / 86_400_000;
		expect(days).toBeGreaterThan(29.9);
		expect(days).toBeLessThanOrEqual(30);
	});

	it('ignores the case and surrounding spaces of the username', async () => {
		expect((await signIn(PASSWORD, nextIp(), '  AnNa ')).status).toBe(200);
	});

	it('rejects an unknown username', async () => {
		const response = await signIn(PASSWORD, nextIp(), 'ben');
		expect(response.status).toBe(401);
		expect(response.headers.getSetCookie()).toEqual([]);
	});

	it('rejects a wrong password', async () => {
		const response = await signIn('wrong password');
		expect(response.status).toBe(401);
		expect(response.headers.getSetCookie()).toEqual([]);
	});

	it('answers 429 after 5 bad attempts from the same x-real-ip', async () => {
		const ip = nextIp();
		const statuses: number[] = [];
		for (let i = 0; i < 6; i++) statuses.push((await signIn('wrong', ip)).status);
		expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
		// Still limited for the right password; another IP is not affected.
		expect((await signIn(PASSWORD, ip)).status).toBe(429);
		expect((await signIn(PASSWORD)).status).toBe(200);
	});
});

describe('locked-down auth endpoints', () => {
	const mutating = [
		['/sign-in/email', { email: placeholderAddress(USERNAME), password: PASSWORD }],
		['/sign-up/email', { username: 'eve', password: 'p4ssword!!', name: 'Eve' }],
		['/is-username-available', { username: 'eve' }],
		['/update-user', { name: 'Hacker' }],
		['/update-user', { username: 'hacker' }],
		['/change-password', { currentPassword: PASSWORD, newPassword: 'n3w-password!!' }],
		['/change-email', { newEmail: placeholderAddress('eve') }],
		['/delete-user', { password: PASSWORD }],
		['/request-password-reset', { email: placeholderAddress(USERNAME) }],
		['/reset-password', { newPassword: 'n3w-password!!', token: 'x' }],
		['/set-password', { newPassword: 'n3w-password!!' }]
	] as const;

	it.each(mutating)('the hook rejects %s with 404', async (path, body) => {
		const cookie = await sessionCookie();
		const { response } = await hook(`/api/auth${path}`, authPost(`/api/auth${path}`, body, cookie));
		expect(response?.status).toBe(404);
	});

	it.each(mutating)('Better Auth itself also rejects %s (disabledPaths)', async (path, body) => {
		const cookie = await sessionCookie();
		const response = await auth.handler(
			new Request(`${ORIGIN}/api/auth${path}`, authPost(path, body, cookie))
		);
		expect(response.status).toBe(404);
	});

	it('creates no user through sign-up', async () => {
		await hook(
			'/api/auth/sign-up/email',
			authPost('', { username: 'eve', password: 'p4ssword!!', name: 'Eve' })
		);
		expect(t.db.select().from(user).all()).toHaveLength(1);
	});

	it('lets the allowlisted get-session through', async () => {
		const cookie = await sessionCookie();
		const { response } = await hook('/api/auth/get-session', { headers: { cookie } });
		expect(response?.status).toBe(200);
		expect(await response?.json()).toMatchObject({ user: { username: USERNAME } });
	});

	it('never changes household_id, even when posted to update-user', async () => {
		const other = t.db.insert(household).values({ name: 'Other' }).returning().get();
		const cookie = await sessionCookie();
		const body = { name: 'Anna', household_id: other.id };
		await hook('/api/auth/update-user', authPost('', body, cookie));
		await auth.handler(new Request(`${ORIGIN}/api/auth/update-user`, authPost('', body, cookie)));
		const [row] = t.db.select().from(user).where(eq(user.id, userId)).all();
		expect(row.household_id).toBe(householdId);
	});

	it('never changes the username, even when posted to update-user', async () => {
		const cookie = await sessionCookie();
		const body = { username: 'hacker' };
		await hook('/api/auth/update-user', authPost('', body, cookie));
		await auth.handler(new Request(`${ORIGIN}/api/auth/update-user`, authPost('', body, cookie)));
		const [row] = t.db.select().from(user).where(eq(user.id, userId)).all();
		expect(row.username).toBe(USERNAME);
	});
});

describe('route guard and sessions', () => {
	it('redirects a protected route without a session to /login with return-to', async () => {
		expect(await hook('/meals?tab=new')).toEqual({
			redirect: '/login?redirectTo=%2Fmeals%3Ftab%3Dnew'
		});
	});

	it('sends a signed-out share through /login and back to /share with its query', async () => {
		const share = '/share?title=Lasagne&text=Lecker+https%3A%2F%2Fr.example%2Flasagne';
		const result = await hook(share);
		const login = new URL(String(result.redirect), ORIGIN);
		expect(login.pathname).toBe('/login');
		const back = safeReturnTo(login.searchParams.get(RETURN_TO_PARAM));
		expect(back).toBe(share);
		expect(shareTarget(new URL(back, ORIGIN).searchParams)).toBe(
			'/meals/new?url=https%3A%2F%2Fr.example%2Flasagne'
		);
	});

	it('serves /healthz, /login and static assets without a session', async () => {
		for (const path of ['/healthz', '/login', '/manifest.webmanifest', '/icons/icon-192.png']) {
			const { response } = await hook(path);
			expect(await response?.text()).toBe('page');
		}
	});

	it('serves a protected route with a session and fills locals with household_id', async () => {
		const cookie = await sessionCookie();
		const { response, locals } = await hook('/meals', { headers: { cookie } });
		expect(await response?.text()).toBe('page');
		expect(locals?.user).toMatchObject({ id: userId, household_id: householdId });
	});

	it('rejects a session whose expiresAt is in the past', async () => {
		const cookie = await sessionCookie();
		t.db
			.update(session)
			.set({ expiresAt: new Date(Date.now() - 1000) })
			.where(eq(session.userId, userId))
			.run();
		expect(await hook('/meals', { headers: { cookie } })).toEqual({
			redirect: '/login?redirectTo=%2Fmeals'
		});
	});

	it('sign-out deletes the session row', async () => {
		const cookie = await sessionCookie();
		expect(t.db.select().from(session).all()).toHaveLength(1);
		await auth.api.signOut({ headers: new Headers({ cookie }) });
		expect(t.db.select().from(session).all()).toHaveLength(0);
		expect(await hook('/meals', { headers: { cookie } })).toHaveProperty('redirect');
	});
});
