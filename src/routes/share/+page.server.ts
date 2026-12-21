import { redirect } from '@sveltejs/kit';
import { shareTarget } from '#lib/share.ts';
import type { PageServerLoad } from './$types';

// Android Web Share Target (see static/manifest.webmanifest). The auth hook already sent signed-out
// users through /login with return-to, so here the share only becomes a prefilled new meal.
export const load: PageServerLoad = ({ url }) => {
	redirect(303, shareTarget(url.searchParams));
};
