// App side of the service worker: registration (production only), the refresh of the open page, the
// change to a new build, the stale banner and the message about an expired session. App and worker
// exchange no messages: a saved page says so itself (`data-stale`).
import { version } from '$app/env';
import { refreshAll } from '$app/navigation';
import { navigating, updated } from '$app/state';
import { tick } from 'svelte';
import { toast } from 'svelte-sonner';
import { de } from '#lib/i18n/de.ts';
import { parseSearchFilters, serializeSearchFilters } from '#lib/search-filters.ts';
import { opensOffline, refreshesOnFocus } from './pages.ts';

/** Focus and visibilitychange usually fire together; one refresh is enough. */
const THROTTLE_MS = 2000;
/** How long a refresh waits for a navigation under way, and for its own answer. */
const ANSWER_MS = 10_000;

/**
 * `stale`: the open page is a saved copy or could not be refreshed. `refreshed` counts how often it
 * got fresh data.
 */
export const freshness = $state({ stale: false, refreshed: 0 });

/** Registers the worker (production build; SvelteKit's own registration is off). */
export function registerWorker(): void {
	navigator.serviceWorker?.register('/service-worker.js').catch(() => {
		// No worker (private mode, unsupported): the app works online without it.
	});
}

/** Under `pnpm dev` no worker runs: removes one left from a production build on the same origin. */
export async function unregisterDevWorker(): Promise<void> {
	for (const r of (await navigator.serviceWorker?.getRegistrations()) ?? []) await r.unregister();
	if (!('caches' in window)) return; // plain http from another device
	for (const key of await caches.keys()) {
		if (/^(data|static)-/.test(key)) await caches.delete(key);
	}
}

/** Asks for the open page itself, only so that the worker saves it. Always after its data. */
function savePage(): void {
	if (!navigator.serviceWorker?.controller || !opensOffline(location)) return;
	fetch(location.href, { cache: 'no-store', signal: AbortSignal.timeout(ANSWER_MS) }).catch(
		() => {}
	);
}

type Reply =
	| { type: 'data'; nodes: ({ type: string; error?: { status?: number } } | null)[] }
	| { type: 'redirect'; location: string };

/**
 * The page's data; `login` when the session has expired; `build` when another build of the app
 * answered; null when the app gave no good answer.
 */
async function askForData(path: string): Promise<Response | 'login' | 'build' | null> {
	try {
		const answer = await fetch(path, {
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
		if (!answer.ok || failed) return null;
		// Data of another build may not fit the code of this page.
		return (answer.headers.get('x-sveltekit-version') ?? version) === version ? answer : 'build';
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
		if (url.pathname !== `${location.pathname}/__data.json`) return original(input, init);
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

export const isFocusLost = () =>
	!document.activeElement || document.activeElement === document.body;

/** A field of the live search, filled or cleared, whose value would change the address. */
function isUnsent(field: HTMLInputElement | HTMLTextAreaElement): boolean {
	if (!field.closest('form[role=search]')) return false;
	const sent = new URLSearchParams(location.search);
	// The first of two values counts.
	const now = new URLSearchParams([[field.name, field.value], ...sent]);
	const filters = (params: URLSearchParams) =>
		serializeSearchFilters(parseSearchFilters(params)).toString();
	return filters(now) !== filters(sent);
}

/**
 * Something is typed: an open dialog, a filled field that has the focus or is in a form that saves,
 * or a search that is still unsent.
 */
const hasInput = () =>
	!!document.querySelector('[data-state=open]:is([role=dialog], [role=alertdialog])') ||
	[
		...document.querySelectorAll<HTMLInputElement>(
			'input:not([type=hidden]), textarea, [contenteditable=true]'
		)
	].some(
		(field) =>
			isUnsent(field) ||
			// The notes editor has no value.
			((field.value ?? field.textContent) &&
				(field === document.activeElement || field.closest('form[method=post i]')) &&
				// Sheets stay in the page while they animate out.
				!field.closest('[data-state=closed]'))
	);

/** What a page load would lose: something typed, a save under way, or an undo still on offer. */
const wouldLose = () =>
	hasInput() ||
	!!document.querySelector(
		`form[aria-busy=true], [data-sonner-toast][data-removed=false] .${UNDO_BUTTON}`
	);

/** The old page takes no more input meanwhile: text typed while the new one loads would be lost. */
function loadAnew() {
	document.body.inert = true;
	location.reload();
}

let latest = 0;

/**
 * Refreshes the open page's data. It never leaves the page or replaces it by an error page: only
 * data from the app is applied. The newest call wins. When another build answered, the page is
 * loaded anew, unless that would lose something; the next refresh or tap then tries again.
 * `onOpen`: a saved page that was just opened is never loaded again, or a slow server would send it
 * round in a circle.
 */
export async function refreshPage(onOpen = false): Promise<void> {
	const mine = ++latest;
	// A navigation under way may have read its data before the change was stored.
	const under = navigating.complete;
	if (under) {
		await Promise.race([under, new Promise((r) => setTimeout(r, ANSWER_MS))]).catch(() => {});
	}
	if (mine !== latest) return;
	const { href, pathname, search } = location;
	const answer = await askForData(`${pathname}/__data.json${search}`);
	if (mine !== latest) return;
	if (location.href !== href) return refreshPage(onOpen);
	if (answer instanceof Response) {
		await apply(answer);
		freshness.refreshed++;
		freshness.stale = false;
		sessionProven();
		savePage();
	} else if (answer === 'login') {
		freshness.stale = false;
		sessionExpired();
	} else {
		if (answer === 'build') sessionProven();
		if (answer === 'build' && !onOpen && !wouldLose()) loadAnew();
		else freshness.stale = true;
	}
}

/** The refresh nobody asked for: only on pages without a form, and never the random /surprise. */
export function refreshOpenPage(): void {
	if (refreshesOnFocus(location)) void refreshPage();
}

/** Sonner's own button is 24px high; this one is a tap target. */
export const ACTION_BUTTON = '!h-11 !px-4 !text-sm';

/** Marks the undo button, so that a new build waits for its toast. */
export const UNDO_BUTTON = 'undo';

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

/**
 * Keeps the open page fresh: on focus, on reconnect, and at once when it is a saved copy. Called once
 * by the root layout, which stays for the life of the document.
 */
export function watchFreshness(onFocus: () => void): void {
	freshness.stale = document.documentElement.hasAttribute('data-stale');
	if (freshness.stale && refreshesOnFocus(location)) void refreshPage(true);
	let last = 0;
	const check = () => {
		if (document.visibilityState !== 'visible' || Date.now() - last < THROTTLE_MS) return;
		last = Date.now();
		onFocus();
		refreshOpenPage();
	};
	window.addEventListener('focus', check);
	document.addEventListener('visibilitychange', check);
	window.addEventListener('online', refreshOpenPage);
	// A new worker took over: only now the files of its build are stored, so the page can be saved.
	navigator.serviceWorker?.addEventListener('controllerchange', savePage);
}

type Target = { url: URL } | null;

/**
 * After a tap inside the app: its data came from the server. A failed page, or data of another build,
 * which may not fit this code, is loaded in full. Not while something is typed in a live search: that
 * only changes the query. A running save or an undo on offer does not count here, unlike in a
 * refresh: the data of the other build is already in the page.
 */
export function navigated(type: string, from: Target, to: Target, status: number): void {
	if (type === 'enter') return;
	const searching = from?.url.pathname === to?.url.pathname && hasInput();
	if (status >= 400 || (updated.current && !searching)) return loadAnew();
	freshness.stale = false;
	freshness.refreshed++;
	sessionProven();
	savePage();
}
