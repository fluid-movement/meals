// The app's view of freshness: which pages show a saved copy (stale banner), and when the open page
// reloads its data. Browser access is injected so it is unit-tested in the server project;
// client.svelte.ts wires it up.
import { REVALIDATED, SERVED_FROM_CACHE, SERVED_FROM_NETWORK } from './messages.ts';
import { dataUrl, isServerFailure, pageKey } from './rules.ts';

/** A worker message as it arrives: right after a deploy an old worker still sends no URL. */
export type ReceivedMessage = { type: string; url?: string; updated?: boolean };

export type PageFreshnessIO = {
	currentUrl: () => string;
	fetch: (url: string) => Promise<Response>;
	/** Gets the pages (`pageKey`) that show a saved copy, whenever that set changes. */
	onStale: (pages: ReadonlySet<string>) => void;
	/** Reloads the current page's data (refreshPage in client.svelte.ts). */
	reload: () => void;
};

/**
 * Asks the server for a page's complete data before a refresh: reloading straight away would
 * replace the open page with an error page if the server fails. A redirect to /login or a 4xx
 * counts as an answer: the reload then offers the login or shows the 404.
 */
export async function serverAnswers(io: PageFreshnessIO, page: URL): Promise<boolean> {
	try {
		return !(await isServerFailure(await io.fetch(dataUrl(page).href)));
	} catch {
		return false;
	}
}

export function createPageFreshness(io: PageFreshnessIO) {
	// Kept per page: a message about a navigation arrives before the location changes, and hovering
	// a link requests a page that is not shown.
	const stale = new Set<string>();
	/** Identifies the latest check; a navigation or a newer check makes older ones void. */
	let latestCheck = 0;

	const currentKey = () => pageKey(new URL(io.currentUrl()));

	function mark(key: string, isStale: boolean) {
		if (stale.has(key) === isStale) return;
		if (isStale) stale.add(key);
		else stale.delete(key);
		io.onStale(new Set(stale));
	}

	/** Applies the outcome of a focus refresh of the current page. */
	function finish(key: string, answered: boolean) {
		mark(key, !answered);
		if (answered) io.reload();
	}

	return {
		/** Handles a message from the worker. */
		receive(message: ReceivedMessage): void {
			const key = message.url === undefined ? currentKey() : pageKey(new URL(message.url));
			if (message.type === SERVED_FROM_CACHE) mark(key, true);
			else if (message.type === SERVED_FROM_NETWORK) mark(key, false);
			else if (message.type === REVALIDATED && key === currentKey()) {
				finish(key, message.updated === true);
			}
		},

		/** Focus refresh of a page the worker does not answer for. */
		async refresh(): Promise<void> {
			const check = ++latestCheck;
			const url = new URL(io.currentUrl());
			const key = pageKey(url);
			const answered = await serverAnswers(io, url);
			if (check === latestCheck && key === currentKey()) finish(key, answered);
		},

		/**
		 * After a navigation. A page the worker does not answer for just came from the network; for
		 * the others the worker's own messages decide.
		 */
		navigated(workerAnswers: boolean): void {
			latestCheck++;
			if (!workerAnswers) mark(currentKey(), false);
		}
	};
}
