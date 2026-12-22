import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// There is no start page of its own: the plan is home (also the manifest's start_url).
export const load: PageServerLoad = () => {
	redirect(307, '/plan');
};
