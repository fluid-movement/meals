import { isRedirect } from '@sveltejs/kit';
import type { RequestEvent } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { actions } from '../../routes/login/+page.server';
import { createAuth, type Auth } from './auth';
import { createAuthHandle } from './auth-handle';
import { shareTarget } from '../share';
import { RETURN_TO_PARAM, safeReturnTo } from './return-to';
import { account, household, session, user } from './db/schema';
import { signInViaHandler } from './sign-in';
import { seedUser } from './test/auth';
import { useTestDb } from './test/db';
import { placeholderAddress } from './username';

const ORIGIN = 'http://localhost';
const USERNAME = 'anna';
const PASSWORD = 'correct horse battery';

const t = useTestDb();
let auth: Auth;
// The login action takes its instance from app.ts, which reads the app's env.
vi.mock('#lib/server/app.ts', () => ({ getAuth: () => auth }));
let userId: string;
let householdId: string;

// Better Auth's memory rate-limit store is module-global, so every request gets its own IP.
let ipCounter = 0;
const nextIp = () => `10.0.${Math.floor(++ipCounter / 250)}.${ipCounter % 250}`;

beforeEach(async () => {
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
async function hook(path: string, init: RequestInit = {}, getAuth = () => auth) {
	const url = new URL(path, ORIGIN);
	const request = new Request(url, init);
	const event = { url, request, locals: {} } as unknown as RequestEvent;
	try {
		const response = await createAuthHandle(getAuth)({
			event,
			resolve: () => Promise.resolve(new Response('page'))
		});
		return { response, locals: event.locals };
	} catch (e) {
		if (isRedirect(e)) return { redirect: e.location };
		throw e;
	}
}

function authPost(body: unknown, cookie?: string) {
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
		const [row] = await t.db.select().from(session).where(eq(session.userId, userId));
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

describe('/api/auth over HTTP', () => {
	const paths = [
		'/api/auth',
		'/api/auth/sign-in/username',
		'/api/auth/sign-out',
		'/api/auth/get-session',
		'/api/auth/unknown'
	];

	it.each(paths.flatMap((path) => [['GET', path] as const, ['POST', path] as const]))(
		'answers 404 to %s %s without asking Better Auth',
		async (method, path) => {
			const cookie = await sessionCookie();
			const credentials = { username: USERNAME, password: PASSWORD };
			const init = method === 'GET' ? { headers: { cookie } } : authPost(credentials, cookie);
			// Better Auth answers 404 to some of these itself, so the status alone proves nothing.
			const getAuth = vi.fn(() => auth);
			const { response } = await hook(path, init, getAuth);
			expect(response?.status).toBe(404);
			expect(getAuth).not.toHaveBeenCalled();
		}
	);

	it('creates and changes no user, account or session', async () => {
		const [other] = await t.db.insert(household).values({ name: 'Other' }).returning();
		const cookie = await sessionCookie();
		const rows = async () => [
			await t.db.select().from(user),
			await t.db.select().from(account),
			await t.db.select().from(session)
		];
		const before = await rows();
		for (const [path, body] of [
			['sign-up/email', { email: placeholderAddress('eve'), password: PASSWORD, name: 'Eve' }],
			['update-user', { name: 'Hacker', household_id: other.id }],
			['change-password', { currentPassword: PASSWORD, newPassword: 'n3w-password!!' }],
			['sign-out', {}]
		] as const) {
			await hook(`/api/auth/${path}`, authPost(body, cookie));
		}
		expect(await rows()).toEqual(before);
	});

	it('keeps sign-up disabled in the config', async () => {
		expect(auth.options.emailAndPassword.disableSignUp).toBe(true);
		const body = {
			email: placeholderAddress('eve'),
			username: 'eve',
			password: PASSWORD,
			name: 'Eve'
		};
		const response = await auth.handler(
			new Request(`${ORIGIN}/api/auth/sign-up/email`, authPost(body))
		);
		expect(response.status).toBe(400);
		expect(await t.db.select().from(user)).toHaveLength(1);
	});
});

describe('login form action', () => {
	async function submit(password: string, ip: string) {
		const url = new URL('/login?redirectTo=%2Fmeals', ORIGIN);
		const request = new Request(url, {
			method: 'POST',
			headers: { 'x-real-ip': ip },
			body: new URLSearchParams({ username: USERNAME, password })
		});
		const cookies = { set: vi.fn() };
		const event = { url, request, cookies } as unknown as Parameters<typeof actions.default>[0];
		try {
			const result = (await actions.default(event)) as { status: number };
			return { status: result.status, cookies };
		} catch (e) {
			if (isRedirect(e)) return { redirect: e.location, cookies };
			throw e;
		}
	}

	it('signs in, sets the session cookie and returns to the page', async () => {
		const { redirect, cookies } = await submit(PASSWORD, nextIp());
		expect(redirect).toBe('/meals');
		expect(cookies.set).toHaveBeenCalledWith(
			'better-auth.session_token',
			expect.any(String),
			expect.objectContaining({ httpOnly: true })
		);
	});

	it('answers 429 to the sixth wrong attempt from one IP', async () => {
		const ip = nextIp();
		const statuses: unknown[] = [];
		for (let i = 0; i < 6; i++) statuses.push((await submit('wrong password', ip)).status);
		expect(statuses).toEqual([400, 400, 400, 400, 400, 429]);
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
		await t.db
			.update(session)
			.set({ expiresAt: new Date(Date.now() - 1000) })
			.where(eq(session.userId, userId));
		expect(await hook('/meals', { headers: { cookie } })).toEqual({
			redirect: '/login?redirectTo=%2Fmeals'
		});
	});

	it('extends a session older than the update age, in the database and in the cookie', async () => {
		const cookie = await sessionCookie();
		// Signed in two days ago; sessions last 30 days and extend at most once a day.
		const expiresAt = new Date(Date.now() + 28 * 86_400_000);
		await t.db.update(session).set({ expiresAt }).where(eq(session.userId, userId));
		const cookies = { set: vi.fn() };
		const appAuth = createAuth(t.db, {
			baseURL: ORIGIN,
			secret: 'x'.repeat(32),
			plugins: [sveltekitCookies(() => ({ cookies }) as unknown as RequestEvent)]
		});

		await hook('/meals', { headers: { cookie } }, () => appAuth);

		const [row] = await t.db.select().from(session).where(eq(session.userId, userId));
		expect(row.expiresAt.getTime()).toBeGreaterThan(expiresAt.getTime() + 86_400_000);
		expect(cookies.set).toHaveBeenCalledWith(
			'better-auth.session_token',
			expect.any(String),
			expect.objectContaining({ maxAge: 30 * 86_400 })
		);
	});

	it('sign-out deletes the session row', async () => {
		const cookie = await sessionCookie();
		expect(await t.db.select().from(session)).toHaveLength(1);
		await auth.api.signOut({ headers: new Headers({ cookie }) });
		expect(await t.db.select().from(session)).toHaveLength(0);
		expect(await hook('/meals', { headers: { cookie } })).toHaveProperty('redirect');
	});
});
