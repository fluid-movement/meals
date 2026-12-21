import { fail, redirect } from '@sveltejs/kit';
import { getAuth } from '#lib/server/app.ts';
import { RETURN_TO_PARAM, safeReturnTo } from '#lib/server/return-to.ts';
import { copyAuthCookies, signInViaHandler } from '#lib/server/sign-in.ts';
import { de } from '#lib/i18n/de.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	if (locals.user) redirect(303, safeReturnTo(url.searchParams.get(RETURN_TO_PARAM)));
};

export const actions: Actions = {
	default: async ({ request, url, cookies }) => {
		const form = await request.formData();
		const field = (name: string) => {
			const value = form.get(name);
			return typeof value === 'string' ? value : '';
		};
		const username = field('username').trim();
		const password = field('password');
		if (!username || !password) return fail(400, { username, error: de.login.missing });

		const response = await signInViaHandler(getAuth(), request, { username, password });
		if (response.status === 429) return fail(429, { username, error: de.login.tooMany });
		// 422: the username breaks the format rules, so it cannot exist; same message as a miss.
		if (response.status === 400 || response.status === 401 || response.status === 422) {
			return fail(400, { username, error: de.login.invalid });
		}
		if (!response.ok) return fail(500, { username, error: de.login.failed });

		copyAuthCookies(response, cookies);
		redirect(303, safeReturnTo(url.searchParams.get(RETURN_TO_PARAM)));
	}
};
