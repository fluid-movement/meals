Implementer: **opus**. Service worker, order of requests and change of build; most of the code exists as a prototype.

Read first in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/proposal-r6.md`: section 4.2 completely, N3, N4 and N11 in section 3, the rows of step 6 under "Checks that matter most" in section 8, "Offline and refresh" in section 10 (ideas already tried and rejected).

**Working code** (not in git; read it there): `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/w5-prototype/`. Its `README.txt` maps the files to paths and says what was run. Take over: `service-worker.ts.txt`, `service-worker.spec.ts.txt` (18 tests), `pages.ts.txt`, `client.svelte.ts.txt`, `undo-toast.ts.txt`, `foundation.e2e.ts.txt` (it replaces the adapted test of the submit issue; the worker is active again), `undo.e2e.ts.txt`, and from `rest.diff.txt` the parts for `src/app.html`, `src/routes/+layout.svelte`, `src/lib/components/app/more-menu.svelte` and `e2e/sw-freshness.e2e.ts`. The submit path is already in the repo; do not bring back the trial versions of `plan-form.ts` and the tags page. German texts go into `src/lib/i18n/de.ts`. **Not** in the prototype: the progress bar and the new banner text.

**Files:** `src/service-worker/index.ts` with its spec (it stays one file), `src/lib/sw/pages.ts` (new), `src/lib/sw/client.svelte.ts`, `src/lib/undo-toast.ts`, `src/app.html` (attribute `data-build`), `src/routes/+layout.svelte`, `src/lib/components/app/more-menu.svelte`, `README.md`, `docs/deploy.md`, e2e.

**Deleted, with their specs:** `messages.ts`, `network-first.ts`, `page-freshness.ts`, `rules.ts` in `src/lib/sw/`. App and worker exchange no messages any more. `offline.ts` stays.

**Two points decided by one writer and seen by nobody else:**
- An ended session asks for nothing. Only an answer 200 of `/login`, or the answer to (or failure of) `POST /logout`, deletes the saved pages.
- A refresh and a tap use different conditions when the build has changed. The refresh waits for typed text, a running save and an undo on offer. The tap only spares a live search with typed text, because it has already put data of the new build into the old code.

**Also:** a thin progress bar in the layout driven by `navigating` (default, not confirmed by the user). A banner text that does not claim a missing connection, because the banner also shows while a new build waits. README section "Service worker and freshness" rewritten and shortened. "The proxy compresses pages" in the checklist of `docs/deploy.md`.

**Defaults not confirmed by the user:** visited in any way counts, an offline tap may be a full page load, the 50 pages opened last are kept.

**Must survive:** the freshness contract (01MAD1GHA8JZDGFN79WD01PM5S), server failures count as offline (01MAEK46M13GJBH24ZKKHEQWCZ), the German offline page, no worker under `pnpm dev`, SvelteKit's default build version (a timestamp; "older" compares it), the golden path. The spec loads the entry file with mocked modules (01MAD2F32G02RPH2V8VM8NG0RE).

The pre-mortem for this area is done (five review rounds, `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/findings.md`).

**AGENTS.md:** the two page lists live in `src/lib/sw/pages.ts`; the app and the worker exchange no messages; a page is saved only when the app asks for it after the data. Correct the existing service worker line where it is outdated.
