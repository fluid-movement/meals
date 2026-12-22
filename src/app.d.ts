import type { AuthSession } from '#lib/server/auth.ts';

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		interface Locals {
			/** Signed-in user (incl. household_id), set by the auth hook. */
			user?: AuthSession['user'];
			session?: AuthSession['session'];
			/** Today's date (YYYY-MM-DD) in the client's time zone, set in hooks.server.ts. */
			today: string;
		}

		interface Error {
			/** No server answered (client only, set in hooks.client.ts). */
			noAnswer?: boolean;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
