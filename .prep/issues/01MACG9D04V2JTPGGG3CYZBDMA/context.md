Run after 01MACFJ63VBZSEYC7GYBDP0K1Z (PostgreSQL; e2e global setup and fixture, done). Runs before the icon issue 01MACF6J8EADEYJ3HZ7A5257SG and the Svelte state issue 01MACG9DCNRTREJD2JHVMMDQVF, which adds one case to `e2e/sw-freshness.e2e.ts` and one double-tap step to `e2e/golden-path.e2e.ts`. Merged in: 01MACG9D68WR3NW9HKPFWBNM2X (no SW under pnpm dev). A pre-mortem review was applied to this issue; follow its hints below.

Read first: `src/service-worker/index.ts` (strategy around 75-114, the comment at 80-82 on fetching the normalized URL), `src/lib/sw/rules.ts` (allowlist, `cacheKey`, `shouldClearOnResponse`, `isStorableResponse`) and its spec, `src/lib/sw/client.ts` (focus revalidation, `watchFocus`, `REVALIDATED` listener), `src/lib/sw/offline.ts`, `src/routes/+layout.svelte`, `src/lib/components/app/more-menu.svelte` (logout posts `CLEAR_DATA_CACHES`), `vite.config.ts` (SvelteKit options live in `sveltekit({...})`; there is no `svelte.config.js`), `playwright.config.ts` (`testMatch: '**/*.e2e.{ts,js}'`), `e2e/auth.e2e.ts`, `e2e/fixture.ts`, `e2e/user.ts`, SvelteKit docs on `kit.serviceWorker.register`. Run `prep knowledge find sw`, `prep knowledge find offline`, `prep knowledge find e2e`. Audit findings: /findings/01MACG6P15ZXP8Z1H04W3VGDW6.md, /findings/01MACG6P1699Q6RXCKT2CWCSHB.md; decision /decisions/01MACG6P15XW7TD92K4XEHS1DV.md (test SW active and blocked).

Reproduce: `pnpm db:up`, `pnpm build && node build` with DATABASE_URL pointing at the compose database, log in, navigate `/plan` → `/meals` twice, then edit/heart/create; compare with Playwright `serviceWorkers: 'block'`.

Implementation hints (from the pre-mortem):
- Name the specs `*.e2e.ts` or nothing runs; do not change `testMatch`.
- `expectControlled(page)`: `await page.evaluate(async () => { await navigator.serviceWorker.ready; return !!navigator.serviceWorker.controller })`; if false, reload once and assert again. Call it before warming and before the first golden-path step.
- Warming for the offline test: `page.goto('/meals')` (full document load while controlled, so the `/meals` HTML is cached), then client nav to `/plan` and back to `/meals`. Two client navigations alone only fill `__data.json` entries, and a reload offline would then show the offline page.
- Offline control: while offline, an uncached route (e.g. `/settings`, or `/meals/new` if never visited) must show the German offline page; this proves the network really is off for the SW. If `context.setOffline(true)` does not reach the SW's own `fetch()` in the installed Playwright version, use `context.route('**/*', r => r.abort())` instead and note why in the spec.
- Data: network-first with no timeout. Timeout race only for `request.mode === 'navigate'` on allowlisted paths. Fall back to the cache only on a network error (TypeError).
- Partial data: store under the stripped key only if the mask has no 0 bits; otherwise `waitUntil(revalidate(cacheKey(url)))`, as the old code did.
- Generation counter: `let gen = 0`; `clearDataCaches` does `gen++`; `networkFirst` captures the generation at the start and skips `put` if it changed. Unit-test it.
- HTML timeout fallback: when the late response arrives, `clients.get(event.resultingClientId)` → `postMessage({type: REVALIDATED, updated: true})`.
- Banner: the SW posts a message (e.g. `{type: 'SERVED_FROM_CACHE'}`) to the client when it answers from the cache; `client.ts` exposes a small reactive flag the root layout renders; a later successful network answer (`REVALIDATED` or a fresh data response) clears it. Keep the message names in `src/lib/sw/` next to the existing ones.
- Registration: `kit.serviceWorker: { register: false }` in `sveltekit({...})` in `vite.config.ts`; in the root layout `onMount`: `if (!dev && 'serviceWorker' in navigator) navigator.serviceWorker.register('/service-worker.js')`. `dev` is exported from `$app/environment`.
- Dev cleanup: `getRegistrations()` → `unregister()` each; delete only the `data-*`/`static-*` caches; reload once if a controller existed (sessionStorage guard).
- Unit tests inject `sleep`/timers (AGENTS.md: never read the clock in tested logic); use Vitest fake timers or a resolvable promise.
- The import dry run in golden-path asserts the meal count before and after (no data written), not markup.
- Leave the emojis in `offline.ts` to the icon issue.

Checker recipes:
- Dev check (throwaway Playwright script against `pnpm dev`, never committed, no second committed config): `goto('/login')`, evaluate `navigator.serviceWorker.register('/service-worker.js', {type:'module'})` and `caches.open('data-x')`, then reload and assert both are gone after at most one automatic reload and that no further reload happens. First check that dev still serves `/service-worker.js` with `register: false`; if not, seed the registration from the previous commit's build.
- Mutation check: temporarily restore stale-while-revalidate for `__data.json` in `src/service-worker/index.ts`, run `pnpm test:e2e` and `pnpm test:unit --run`, record that golden-path and the unit tests fail, then revert and confirm green again.
- Stability: `pnpm test:e2e --repeat-each=3` passes.

Golden-path e2e is a user-approved process fix: it becomes the standing gate, and every later issue's checker runs `pnpm test:e2e` including `e2e/golden-path.e2e.ts`.
