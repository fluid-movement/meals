/* eslint-disable svelte/prefer-svelte-reactivity -- the URLs here are read once, never kept as state */
// App side of the service worker: registration (production only), the refresh of the open page, the
// message about an expired session, and the wiring of page freshness (src/lib/sw/page-freshness.ts)
// to the browser: worker messages, focus and navigation.
import { refreshAll } from '$app/navigation';
import { navigating } from '$app/state';
import { tick } from 'svelte';
import { toast } from 'svelte-sonner';
import { de } from '#lib/i18n/de.ts';
import { CACHE_STATUS, REVALIDATE, type AppMessage } from './messages.ts';
import { createPageFreshness, type ReceivedMessage } from './page-freshness.ts';
import { dataUrl, isCacheableRequest, isFocusRefreshed } from './rules.ts';

const SCRIPT_URL = '/service-worker.js';

/** Caches the worker creates (src/service-worker/index.ts). */
const WORKER_CACHE_PREFIXES = ['data-', 'static-'];

/** Set once the dev cleanup reloaded the tab, so it never reloads twice. */
const DEV_RELOAD_FLAG = 'meal-inspo:sw-dev-reload';

/** Registers the worker (production build; SvelteKit's own registration is off). */
export function registerWorker(): void {
	if (!('serviceWorker' in navigator)) return;
	navigator.serviceWorker.register(SCRIPT_URL).catch(() => {
		// No worker (private mode, unsupported): the app works online without it.
	});
}

/**
 * Under `pnpm dev` no worker runs: removes a registration left from an earlier dev session or a
 * production build on the same origin, deletes its caches and, if a worker controlled this page,
 * reloads once (guarded by sessionStorage, so it can never loop).
 */
export async function unregisterDevWorker(): Promise<void> {
	if (!('serviceWorker' in navigator)) return;
	const controlled = navigator.serviceWorker.controller !== null;
	const registrations = await navigator.serviceWorker.getRegistrations();
	const removed = await Promise.all(registrations.map((r) => r.unregister()));
	if ('caches' in window) {
		for (const key of await caches.keys()) {
			if (WORKER_CACHE_PREFIXES.some((prefix) => key.startsWith(prefix))) await caches.delete(key);
		}
	}
	if (controlled && removed.some(Boolean) && !sessionStorage.getItem(DEV_RELOAD_FLAG)) {
		sessionStorage.setItem(DEV_RELOAD_FLAG, '1');
		location.reload();
	}
}

/** How long a refresh waits for a navigation under way, and for its own answer. */
const ANSWER_MS = 10_000;

/** `refreshed` counts how often the open page got fresh data. */
export const freshness = $state({ refreshed: 0 });

type Reply =
	| { type: 'data'; nodes: ({ type: string; error?: { status?: number } } | null)[] }
	| { type: 'redirect'; location: string };

/** The page's data; `login` when the session has expired; null when the app gave no good answer. */
async function askForData(url: URL): Promise<Response | 'login' | null> {
	try {
		const answer = await fetch(url, {
			cache: 'no-store',
			signal: AbortSignal.timeout(ANSWER_MS)
		});
		// The first line holds all nodes; streamed values would follow it.
		const [first] = (await answer.clone().text()).split('\n', 1);
		const reply = JSON.parse(first) as Reply;
		if (reply.type === 'redirect') {
			return new URL(reply.location, location.origin).pathname === '/login' ? 'login' : null;
		}
		const failed = reply.nodes.some((n) => n?.type === 'error' && (n.error?.status ?? 500) >= 500);
		return answer.ok && !failed ? answer : null;
	} catch {
		return null; // no answer, or one that is not from the app
	}
}

/**
 * Runs `refreshAll()` on an answer already in hand: a second request could fail or meet an ended
 * session, and SvelteKit would then leave the page. It reads `window.fetch` when it asks.
 */
async function apply(answer: Response) {
	const original = window.fetch;
	window.fetch = (input, init) => {
		const url = new URL(input instanceof Request ? input.url : input, location.origin);
		if (url.pathname !== dataUrl(new URL(location.href)).pathname) return original(input, init);
		window.fetch = original;
		return Promise.resolve(answer);
	};
	const focused = document.activeElement;
	try {
		await refreshAll();
	} finally {
		window.fetch = original;
	}
	// A row that moves in a sorted list loses the focus: give it back, unless the user has moved it.
	await tick();
	if (focused instanceof HTMLElement && focused.isConnected && isFocusLost()) {
		focused.focus({ preventScroll: true });
	}
}

const isFocusLost = () => !document.activeElement || document.activeElement === document.body;

let latest = 0;

/**
 * Refreshes the open page's data. It never leaves the page or replaces it by an error page: only
 * data from the app is applied, otherwise nothing changes. The newest call wins.
 */
export async function refreshPage(): Promise<void> {
	const mine = ++latest;
	// A navigation under way may have read its data before the change was stored.
	const under = navigating.complete;
	if (under) {
		await Promise.race([under, new Promise((r) => setTimeout(r, ANSWER_MS))]).catch(() => {});
	}
	if (mine !== latest) return;
	const { href } = location;
	const answer = await askForData(dataUrl(new URL(href)));
	if (mine !== latest) return;
	if (location.href !== href) return refreshPage();
	if (answer === 'login') sessionExpired();
	else if (answer) {
		await apply(answer);
		freshness.refreshed++;
		sessionProven();
	}
}

/** Sonner's own button is 24px high; this one is a tap target. */
export const ACTION_BUTTON = '!h-11 !px-4 !text-sm';

const LOGIN_TOAST = 'login';

/** Page and input stay; the login opens separately. */
export function sessionExpired(): void {
	toast.error(de.login.expired, {
		id: LOGIN_TOAST,
		duration: Infinity,
		classes: { actionButton: ACTION_BUTTON },
		action: { label: de.login.submit, onClick: () => window.open('/login', '_blank') }
	});
}

/** Ends the message; for any answer that only a signed-in user gets. */
export const sessionProven = () => void toast.dismiss(LOGIN_TOAST);

/** Focus and visibilitychange usually fire together; one revalidation is enough. */
const THROTTLE_MS = 2000;

export type FreshnessOptions = {
	/** Called whenever the window regains focus. */
	onFocus: () => void;
	/** Called with the pages (`pageKey`) that show a saved copy, whenever that set changes. */
	onStale: (pages: ReadonlySet<string>) => void;
	/** Reloads the current page's data; called only after the server answered for this page. */
	reload: () => void;
};

/**
 * Listens to the worker's messages and to window focus. On focus the pages in the focus list
 * (`isFocusRefreshed`) are refreshed: cached pages through the worker, the others, and every page
 * without a worker, through the page's own check. Call `navigated` after every navigation.
 */
export function watchFreshness({ onFocus, onStale, reload }: FreshnessOptions): {
	navigated: (type: string, status: number) => void;
	stop: () => void;
} {
	const sw = 'serviceWorker' in navigator ? navigator.serviceWorker : undefined;
	const pages = createPageFreshness({
		currentUrl: () => location.href,
		fetch: (url) => fetch(url),
		onStale,
		reload
	});
	let last = 0;

	/** The worker controlling this page, if it is the one that answers for the current page. */
	const answeringWorker = () =>
		isCacheableRequest(new URL(location.href), 'GET', location.origin)
			? (sw?.controller ?? null)
			: null;

	const onMessage = (event: MessageEvent) => {
		const message = event.data as ReceivedMessage | null;
		if (message) pages.receive(message);
	};

	const onRegainFocus = () => {
		if (document.visibilityState !== 'visible') return;
		const now = Date.now();
		if (now - last < THROTTLE_MS) return;
		last = now;

		onFocus();
		if (!isFocusRefreshed(new URL(location.href))) return;
		const worker = answeringWorker();
		if (worker) {
			const message: AppMessage = { type: REVALIDATE, url: location.href };
			worker.postMessage(message);
		} else {
			void pages.refresh();
		}
	};

	sw?.addEventListener('message', onMessage);
	window.addEventListener('focus', onRegainFocus);
	document.addEventListener('visibilitychange', onRegainFocus);
	// The document itself may have come from the cache before this listener existed.
	const query: AppMessage = { type: CACHE_STATUS };
	sw?.controller?.postMessage(query);

	return {
		navigated: (type, status) => {
			pages.navigated(answeringWorker() !== null);
			if (type === 'enter' || status >= 400) return;
			freshness.refreshed++;
			sessionProven();
		},
		stop: () => {
			sw?.removeEventListener('message', onMessage);
			window.removeEventListener('focus', onRegainFocus);
			document.removeEventListener('visibilitychange', onRegainFocus);
		}
	};
}
