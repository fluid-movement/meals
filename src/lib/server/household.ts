import { error } from '@sveltejs/kit';

/**
 * The caller's household id, taken from the session only: never from client input.
 * Protected routes always have a user (the auth hook redirects otherwise); this guards anyway.
 */
export function householdIdOf(locals: App.Locals): string {
	const householdId = locals.user?.household_id;
	if (!householdId) error(401);
	return householdId;
}
