import { APP_TIMEZONE } from '$app/env/private';
import { resolveTimeZone } from '#lib/server/timezone.ts';
import type { LayoutServerLoad } from './$types';

// The app's zone (validated, UTC if unset) goes to the client so server rendering and hydration
// format timestamps with the same zone.
export const load: LayoutServerLoad = () => ({
	appTimeZone: resolveTimeZone(undefined, APP_TIMEZONE)
});
