# findings

## Entries

* [Playwright starts the webServer before globalSetup](/findings/01MAC30MQG8TAFYXVJP20YGS1J.md) - `createGlobalSetupTasks` in `node_modules/playwright/lib/runner/index.js` runs plugin setup (webServer) before `globalSetups`.
* [SvelteKit 3 module locations](/findings/01MAC30MQGYW50M0100RJ2Z4Z1.md) - `building` and `dev` come from `$app/env`.
* [adapter-node bundles devDependencies and keeps `dependencies` external](/findings/01MAC30MQHSN91WD7VZXS35P64.md) - Only `better-sqlite3` is in `dependencies`.
* [Lint needed tooling ignores and two reformatted files](/findings/01MAC30MQHTTGEJMJ324Y7CZA8.md) - `pnpm lint` already failed at HEAD, for three reasons: - prettier flagged `.prep/`, `.agents/` and `skills-lock.json`; - eslint's project service flagged files under `.agents/`; - `src/lib/utils.ts` and `src/routes/layout.css` used double quotes.
* [APP_TIMEZONE was already declared](/findings/01MAC391AG1AQSG9BZNA003T0Q.md) - It is declared in `src/env.ts`, so `import { APP_TIMEZONE } from '$app/env/private'` works.
* [`shadcn-svelte add` downgraded tailwind-variants](/findings/01MAC391AGCW72YEV1156Q65KW.md) - The CLI changed `tailwind-variants` from ^4.1.0 to ^3.3.1 in package.json.
* [Menu contents are not visible in SSR](/findings/01MAC391AGJFW6AG0G6M5SG8N2.md) - The Mehr menu items render only after opening the dropdown.
* [Without an IP header, production mode uses one shared bucket per path](/findings/01MAC3RK0QJ5QJF8WS97KN269K.md) - `getIP` falls back to `127.0.0.1` only in test and dev mode.
* [Better Auth's memory rate-limit store is module-global](/findings/01MAC3RK0QRW7TV6ZNM83W0SA1.md) - `node_modules/better-auth/dist/api/rate-limiter/index.mjs` keeps one `Map` for all auth instances in the process.
* [The built-in sign-in rule is 3 per 10 s](/findings/01MAC3RK0R70HMQM6R4W6Z6PV2.md) - Better Auth's default special rule for `/sign-in*` is 3 attempts per 10 s.
* [shadcn `input.svelte` fails this repo's eslint as generated](/findings/01MAC3RK0RCD4FVCMYXR1N65GK.md) - It assigns `value = $bindable()` from an `any`-typed prop.
* [The smoke e2e test changed meaning](/findings/01MAC3RK0RMWRPCR6X9NTX71QV.md) - `home page loads` would now land on `/login`.
* [The `sveltekitCookies` plugin ignores handler calls](/findings/01MAC3RK0RXJ25YA1XMHQYR8GP.md) - It returns early when `ctx._flag === 'router'` (`better-auth/dist/integrations/svelte-kit.mjs`).
* [`shadcn-svelte add` is interactive when a dependency already exists](/findings/01MAC48VKZ4FTNGZK5X0455DY6.md) - - `add dialog` wants to overwrite `button`.
* [SvelteKit `?/action` replaces the page query](/findings/01MAC48VM01ZYM59SFNX3VD7HT.md) - - An action URL of `?/restore` on `/meals?archived=1` posts to `/meals?/restore`, and the page that renders afterwards has lost `archived=1`.
* [eslint `svelte/no-navigation-without-resolve` ignores `<!-- eslint-disable-next-line -->` on multi-line `<a>`](/findings/01MAC48VM045AM89078X481JJY.md) - - An `eslint-disable` / `eslint-enable` block comment pair around the external recipe link works.
* [deleteSessions(userId) in the brief does not exist](/findings/01MAC4H5K3F6WAT7MMDM3QYCRM.md) - In better-auth 1.7.31, `internalAdapter.deleteSessions` takes an array of session tokens.
* [Better Auth user type lacks household_id](/findings/01MAC4H5K41KT0347690KG4XAJ.md) - The type returned by `findUserByEmail` does not include the additional field `household_id`.
* [The runtime image previously had no better-auth](/findings/01MAC4H5K49W5S8JYTHF470P78.md) - Before this change, better-auth and drizzle-orm were devDependencies bundled into the SvelteKit build, so the prod `deps` stage did not contain them.
* [Category merge cannot produce same-name tag duplicates](/findings/01MAC4TP4F7F2VPV7NYCTNNNW4.md) - The brief says category merge "merges resulting same-name duplicates".
* [Käse/Kase cannot coexist as two stored tags](/findings/01MAC4TP4FSC25EJBR1A6G7S8F.md) - Both normalize to `kase`, so `createTag` returns the existing tag.
* [ESLint flags untyped inline callback params passed to typed component props](/findings/01MAC5BF154KHAWV4JYC78SBEJ.md) - `@typescript-eslint/no-unsafe-argument` fired on `onadd={(slot) => ...}` in a `.svelte` template.
* [`shadcn-svelte add` overwrites existing components when run with `--overwrite`](/findings/01MAC5BF15FZBJVCY1HY89YCG7.md) - It has no flag to skip files that already exist.
* [Run the checks through pnpm](/findings/01MAC5FZE553YDTVMP1S5EQF4X.md) - `npx prettier` fails with EBADDEVENGINES.
* [Search page does not exist yet](/findings/01MAC5P6H6A4VSMS1JP9X15QV3.md) - Acceptance criterion 1 mentions the search page, but there is no `/search` route in this repo.
* [`GotoOptions` in this SvelteKit version](/findings/01MAC5WQY3F68R6F1Q5CAKHY56.md) - `keepFocus` and `noScroll` no longer exist, and `replaceState` is deprecated.
* [Client specs run under Vitest browser](/findings/01MAC5WQY4Y2AXQZD3Y8RMBWMK.md) - The client project works in this environment: `tag-chip.svelte.spec.ts` ran in Chromium.
* [adapter-node's default body limit is 512K](/findings/01MAC6G3P32YQBZM7FX0GPTJ8G.md) - `node_modules/@sveltejs/adapter-node/src/handler.js` defaults `BODY_SIZE_LIMIT` to `512K`, and `parse_as_bytes` accepts the K, M and G suffixes.
* [The JSON Schema does not limit URLs to http and https](/findings/01MAC6G3P3ZMC91CSC14P3BDB1.md) - `z.toJSONSchema` renders the shared `httpUrl` as `format: uri` with no protocol restriction.
* [Kit's CSRF check blocks POSTs without an Origin header](/findings/01MACBBMZH710XM8T561BSJ1DQ.md) - A Playwright `request.post('/logout')` without an `Origin` header got a response with no Clear-Site-Data.
* [Chromium offline emulation also covers service worker fetches](/findings/01MACBBMZHGF38XSNQZASM436V.md) - `context.setOffline(true)` in Playwright was enough to exercise the worker's offline paths, so criterion 4 can be checked automatically.
* [undici fetch with `redirect: 'manual'` returns the real 3xx response](/findings/01MACBYVZSPJRYPD4C257R20A2.md) - Unlike browsers, Node/undici give access to the status and `Location` header, so manual hop-by-hop validation works.
* [Heredoc file writes through Bash can hang in this environment](/findings/01MACBYVZTN3CBW269B00CR6HG.md) - A Bash call that created the fixture files with `cat <<'EOF'` wrote all the files but never returned and had to be stopped.
* [archiveMeal signature](/findings/01MACCA8RW4KZ41XQQ3ZMQJ0J9.md) - `archiveMeal` takes a `now: Date` argument, which the tests supply.
* [Both planner loaders changed](/findings/01MACCA8RX4AW5T8100M2Y3PW0.md) - The planner loader changes touch both `/plan` and `/plan/[date]`, since the strip appears in the slot picker on both pages.
* [375px check was on the empty state only](/findings/01MACCG6A26PKKSE4RYABBB6QJ.md) - I ran a temporary Playwright spec (since deleted) against the built app with the seeded e2e DB.
* [Checks run](/findings/01MACCG6A2DGKRPF45W904MY0B.md) - `pnpm exec vitest run` on the two new spec files: 11 tests pass.
* [Checks run](/findings/01MACCMPFPBT63XY1RS7NPX3E6.md) - `vitest --project server src/lib/import-export` passed (7 tests).
* [npx fails inside the repo](/findings/01MACCMPFPHC82G5NFX6G2Q2A3.md) - `npx` run from the repo root errors with EBADDEVENGINES because devEngines requires pnpm.
* [Turning off rolling updates on Coolify depends on the version](/findings/01MACD1A4M2BP3K1BBWGP6MKPJ.md) - Coolify has no plain "rolling updates" toggle.
* [Coolify's own healthcheck would fail on this image without the Dockerfile HEALTHCHECK](/findings/01MACD1A4M48KX1Z9VZEWKZNFP.md) - The runtime image is bookworm-slim, which has no curl or wget.
* [The AWS SDK sends a Buffer body as a plain PUT that S3-compatible servers accept](/findings/01MACD1A4NF4YNG3AW5Y8KC4RX.md) - With the fake S3 server, the received body gunzipped directly into a valid DB, with no aws-chunked framing.
* [Regenerating needs the whole `drizzle/` folder removed](/findings/01MACDHSQMGBHV43T1D7X4Q2E1.md) - If only the `.sql` and meta files are deleted, `drizzle-kit generate` fails with ENOENT on `meta/_journal.json`.
* [The username plugin's create hook also validates and checks uniqueness on `internalAdapter.createUser`](/findings/01MACDHSQMQQC72XE3FEBF969C.md) - In `better-auth/dist/plugins/username/index.mjs`, `databaseHooks.user.create.before` runs `validateUsername` (format and uniqueness) for any path other than `/sign-up/email` and `/update-user`, which includes CLI calls with no path.
* [The existing local `./data/app.db` is stale](/findings/01MACDHSQN5Q9TMR95DJ44EYXG.md) - `./data/app.db` was built from the old migrations.
* [docs/deploy.md still mentions "email" once, as a Coolify notification channel](/findings/01MACDHSQNG5K3CMYQB4AWNYJR.md) - Line 54 reads "enable a channel (email, Telegram, ...)".
* [Process env wins over the env file](/findings/01MACDZE2YYBSAK134AEKBXZAX.md) - `BETTER_AUTH_SECRET=zzz tsx --env-file-if-exists=.env -e 'console.log(process.env.BETTER_AUTH_SECRET)'` printed `zzz`, although the temp `.env` held a different value.
* [Checks](/findings/01MACDZE2Z87HFMNSY0MX5Q2QH.md) - `pnpm check` passes.
* [Missing .env prints a notice](/findings/01MACDZE2ZX9NFB5NAAJPENNY7.md) - With `--env-file-if-exists` and no `.env` file, tsx prints ".env not found.
* [Remaining `aws-sdk` strings in the lockfile are not from this code](/findings/01MACE4Q974VE4QGCTTBPNFMY1.md) - `pnpm-lock.yaml` still mentions `@aws-sdk/client-rds-data` in drizzle-orm's optional peer entries.
* [Root cause: rl.close() emitted 'close' before the line was resolved](/findings/01MACEF3WJG8KVKSK36J0VTDYR.md) - I reproduced the error in a python3 `pty.fork` harness with both `pnpm cli` and `node dist/cli.js`.
* [End-to-end pty verification (python3 pty, temp DATA_DIR from mktemp -d, random secret)](/findings/01MACEF3WJQKXDFSKGZ64MW9KQ.md) - - `pnpm cli user create andre`: typed `correct horsx<BS>e bätt` and then `correct horse bätt` at the repeat prompt.
* [Checks run](/findings/01MACEF3WKN44N1JRMG29GG27K.md) - - `pnpm check`: 0 errors, 0 warnings.
* [Passwords shorter than 12 characters are rejected by Better Auth](/findings/01MACEF3WMJ3W63TPFY8K5SXMJ.md) - My first pty runs used 9-character passwords and failed with "Password must be at least 12 characters long." That error comes from the existing password policy, not from the prompt.
* [Pre-migration snapshot still exists in code](/findings/01MACEN2ZRFFEE21FK9ESC7ZWK.md) - `src/lib/server/db/migrate.ts` still snapshots to `DATA_DIR/backups/pre-migrate-*.db` (it keeps 5) before pending migrations, and docs/deploy.md mentions it.
* [`npx prettier` fails in this repo](/findings/01MACEN2ZS55SAFJB710DJTQGX.md) - devEngines requires pnpm, so `npx` aborts with EBADDEVENGINES.
* [Inventory of installed shadcn components (context for all "has a shadcn equivalent" findings)](/findings/01MACFK1HDYY63H8FH25K518YR.md) - `src/lib/components/ui` contains only: button, card, dialog, dropdown-menu, input, label, sheet, sonner, textarea.
* [CONFIRMED BUG 1 (high): the SW serves stale `__data.json` right after mutations, so the UI lags or never updates](/findings/01MACG6P15ZXP8Z1H04W3VGDW6.md) - Where: src/service-worker/index.ts:75-92 (`staleWhileRevalidate`), src/lib/sw/rules.ts:206-211 (allowlist `/meals`, `/meals/[id]`, `/plan`, `/requests`), src/lib/sw/rules.ts:241-247 (`cacheKey` drops `x-sveltekit-invalidated`).
* [CONFIRMED BUG 2 (high, dev ergonomics): the SW is registered under `pnpm dev`](/findings/01MACG6P1699Q6RXCKT2CWCSHB.md) - Where: vite.config.ts (no `serviceWorker` option), `src/service-worker/index.ts` exists, so SvelteKit auto-registers it.
* [CONFIRMED BUG 3 (medium): planner item sheet drops unsaved input when page data refreshes](/findings/01MACG6P17MJYCPX64RA5GWN9X.md) - Where: src/lib/components/plan/item-sheet.svelte:34-38.
* [CONFIRMED BUG 4 (medium): search and surprise inputs desync from the URL](/findings/01MACG6P182TBWG27XSA0PPZ2A.md) - Where: src/routes/search/+page.svelte:33-36 (`q`, `maxMinutes` seeded once from `data.filters`), src/routes/surprise/+page.svelte:44-45 (`maxMinutes`).
* [CONFIRMED BUG 5 (medium): debounce timer outlives the page and throws](/findings/01MACG6P18GY221M8WTV5CTK82.md) - Where: src/routes/search/+page.svelte:37,48-58 and src/routes/surprise/+page.svelte:46,58-67.
* [LIKELY BUG 6: LikeButton is a non-idempotent toggle with optimistic UI](/findings/01MACG6P19A50GJ4M06VBHDPAK.md) - Where: src/lib/components/meals/like-button.svelte:20-25, src/lib/server/like-action.ts:11-19.
* [LIKELY BUG 7: `{#key values}` drops unsaved edits whenever page data reloads](/findings/01MACG6P1AEMAZ0RB9Z565JJ2C.md) - Where: src/routes/meals/new/+page.svelte:20,43-62 and src/routes/meals/[id]/edit/+page.svelte:19-20,45-49.
* [LIKELY ISSUE 8: native `<select>` left in two places despite shadcn](/findings/01MACG6P1AS1PPTQRH6YZ8NK37.md) - src/lib/components/meals/tag-picker.svelte:204-213 (category when adding a tag), src/routes/tags/+page.svelte:56 and its use at lines 221, 266 and 316 (category in rename dialog, merge target, merge-category target).
* [MINOR: tags page](/findings/01MACG6P1B5EA4HQYT2JW5SQX2.md) - src/routes/tags/+page.svelte:66-70 and 49: a failed action both toasts and keeps a persistent inline `form.error` banner until the next submit; `dialog = null` right after success empties the dialog content before the close animation ends (content is rendered conditionally on `dialog`).
* [MINOR: requests date format uses the viewer's zone](/findings/01MACG6P1C9GS0FFXKKF2VZXSK.md) - src/routes/requests/+page.svelte:17: `Intl.DateTimeFormat('de-DE', { dateStyle: 'medium' })` has no `timeZone`.
* [VERIFIED SAFE](/findings/01MACG6P1DSCKV5EK0SJ7EPBBB.md) - - No module-level request state on the server: `let db`/`auth` in src/lib/server/app.ts are singletons, and `device = $state(...)` in src/lib/client-today.svelte.ts is never written on the server (only `onMount` calls `refreshDeviceToday`).
* [Static checks](/findings/01MACG6P1DWKHD4RGQTFCPQ56P.md) - - `pnpm check`: 0 errors, 0 warnings (2204 files), including `tsc -p src/service-worker`.
* [How to tell dev-only HMR quirks from real bugs](/findings/01MACG6P1E061HWEGJENTNBARY.md) - 1.
* [The knowledge base still holds SQLite-era decisions that this change supersedes](/findings/01MACXFD3QNFSS0RP9J5YSWXYM.md) - I did not edit `.prep` (the brief forbids it), so the knowledge updates are left to you.
* [Drizzle wraps Postgres errors](/findings/01MACXFD3RRRDQG1NX5EXXZJS8.md) - How I know: the converted meals spec.
* [TRUNCATE does not remove triggers or functions a spec creates](/findings/01MACXFD3TZCQT653TPNMJ2ZE4.md) - How I know: the converted meals and requests specs.
* [Without statistics, the Postgres planner picks badly on bulk-loaded test tables](/findings/01MACXFD3V7XPX58KQEQ4XPQD6.md) - How I know: EXPLAIN ANALYZE on a scratch db (see the perf spec decision).
* [The knowledge base still holds SQLite-era decisions that this change supersedes](/findings/01MAD0AWRWD3H42S2XK68DCAX5.md) - I did not edit `.prep` (the brief forbids it), so the knowledge updates are left to you.
* [Drizzle wraps Postgres errors](/findings/01MAD0AWRWE8PVEB23MFQA4M6Y.md) - How I know: the converted meals spec.
* [TRUNCATE does not remove triggers or functions a spec creates](/findings/01MAD0AWRXHJVK2FMKH0ZFG1BB.md) - How I know: the converted meals and requests specs.
* [Without statistics, the Postgres planner picks badly on bulk-loaded test tables](/findings/01MAD0AWRYDBFA0CKPXTWYJJYK.md) - How I know: EXPLAIN ANALYZE on a scratch db (see the perf spec decision).
* [`dev` comes from `$app/env` in this Kit version, not `$app/environment`](/findings/01MAD2F32Q6QPBRTWCFACEH7TR.md) - `import { dev } from '$app/environment'` failed `pnpm check` ("Cannot find module").
* [Playwright 1.66 `context.setOffline(true)` reaches the worker's own fetch()](/findings/01MAD2F32SCNRQDKN3FAF2JXEV.md) - In the offline e2e, unvisited `/tags` gets the worker's German offline page and cached pages render from the cache.
* [adapter-node serves /service-worker.js without Cache-Control](/findings/01MAD2F32VETYT3Z57TNXGE60Q.md) - `curl -I http://localhost:5199/service-worker.js` against `node build` returned 200 with `content-type: text/javascript` and no `cache-control`.
* [Dev still serves /service-worker.js with register: false](/findings/01MAD2F32WADNWS8RXMW815YYE.md) - Kit's dev middleware serves `import '/@fs/…/src/service-worker/index.ts'` whatever the `register` setting is.
* [SvelteKit mask semantics](/findings/01MAD2F32Y59Z4RRSFD3GF61DY.md) - In `node_modules/@sveltejs/kit/src/runtime/server/respond.js:161-165` the server splits the mask into booleans with `node === '1'`.
* [`node build` once kept running after SIGTERM, holding a Postgres connection](/findings/01MAD2F330038138YVBWA85J47.md) - In one of my two `node build` runs on port 5199, SIGTERM closed the listener, but the process stayed alive for about 3 minutes with an idle connection to the database.
* [Sticky banner shifts the desktop sidebar](/findings/01MAD2F332YY36680XRJZ564HN.md) - On desktop the 36 px banner sits above the `h-dvh` sticky sidebar, so while the banner shows the page gains 36 px of scroll.
* [Lucide 1.94 renamed several icons](/findings/01MAD3BVC007SBYTEZ6CAX56E5.md) - Under `@lucide/svelte/icons/*` there is no `trash-2`, `archive-restore`, `history` or `triangle-alert`.
* [No emojis outside components and routes](/findings/01MAD3BVC24R36Z7TRW9FJ5PJY.md) - After the previous issues, the manifest, `src/app.html`, the skills/meal-import examples, e2e and seed text were already emoji-free.
* [/meals/new and edit pages are not refreshed on focus](/findings/01MAD4576E5MVXGZ7CVNF0V76X.md) - `isCacheableRequest` excludes them, so focus revalidation never reloads their data.
* [Throwaway checks run (file deleted)](/findings/01MAD4576GG1NG6CFZZ1Q15R0X.md) - With the service worker blocked: typing in /search or /surprise and then clicking the Plan nav link gave no pageerror, and the URL stayed on /plan after 1s.
* [First unit run after idle failed on a Postgres connect timeout](/findings/01MAD4576JS5ZFD1Z6KF2HXVPQ.md) - `pnpm test:unit --run` hit "Tests need Postgres ...
* [Contrast helper and measured values](/findings/01MAD5M1M4HJK2NW8B5C7R10SJ.md) - `src/lib/server/test/contrast.ts` parses the `:root` and `.dark` blocks of `layout.css`, converts oklch to sRGB with the CSS Color 4 matrices (clamped to gamut), and alpha-composites tints in sRGB.
* [Theme class switches after hydration](/findings/01MAD5M1M6MDM1ZS4Z2SH09PTM.md) - If the "Mehr" menu is clicked before hydration finishes, nothing opens.
* [Plural "eure" in the strip's empty text](/findings/01MAD5M1M88QP7XSMAR9JXM9KK.md) - `de.suggest.emptyText` says "importiere eure Sammlung", which breaks the singular-du decision.
* [`shadcn-svelte add` overwrote existing ui files although `-y`/`--overwrite` were not passed](/findings/01MAEAYPDHQK07SMQ2R1ME71ZM.md) - `shadcn-svelte@1.8.2 add select radio-group toggle toggle-group collapsible popover command` needs a TTY, and it exits without doing anything when stdin is closed.
* [The generated shadcn-svelte Select does have a `Select.Value`](/findings/01MAEAYPDJN7SDGV4ZKPSNFQC3.md) - The current registry generates `select-value.svelte` and exports `Value`, contrary to the brief.
* [Type-aware ESLint cannot type .svelte components imported through an index.ts](/findings/01MAEAYPDMXG4WCXC73R2HD68B.md) - Props and module exports of `.svelte` files imported through `index.ts` come out as `any` or error types under the projectService lint.
* [`shadcn-svelte add badge alert` needs a pty; with one it overwrote nothing](/findings/01MAECDFQ3XQCHX4RTX7ZCM9AY.md) - - **With stdin closed:** the CLI showed the "Ready to install" prompt and exited without installing.
* [Checker-script results (throwaway, not committed)](/findings/01MAECDFQ4PTBCVJ8YY3M5286N.md) - - **Setup:** Playwright with `devices['iPhone 13']` and hasTouch on `pnpm dev --port 5199`, against the throwaway database `mi_ds2b_98558` (now dropped).
* [Checks run](/findings/01MAECDFQ6ZRWJJCS1FM3H2D98.md) - - `pnpm check`: 0 errors.
* [Long names also overflowed whole pages, not only the merge dialog](/findings/01MAEE9FEV8RYF8D4TF1AJC0WT.md) - With a 72-character unbroken tag name at 375px, html scrolled sideways on /search (564px) and /meals/<id>/edit (601px) because of the tag chips.
* [Long-name measurements](/findings/01MAEE9FEXPMCDK2A22839S7XY.md) - - **Data:** a 72-character unbroken name for a tag, a category and a meal, plus a 77-character multi-word tag and a long multi-word meal name.
* [Checks run after the fix](/findings/01MAEE9FEZPZCHXX92J5ZDFWW3.md) - - `pnpm check`: 0 errors.
* [Why the category overflow was missed in the previous round](/findings/01MAEFJ5J3Z3K26438PW0J82TK.md) - The earlier seed had a 72-character category, but no tag was in it.
* [Full sweep with long values](/findings/01MAEFJ5J5TVRHF81T5MD6KW9M.md) - - **Values:** 72 characters, unbroken, for meal, category, tag, tag alias, user display name (also as cook and requester), meal, plan and wish notes, book title and page, login name, search text and import fields.
* [Ordinary names look exactly the same](/findings/01MAEFJ5J7EQGY8XEXNR9ZSAKC.md) - 75 screenshots with ordinary names (routes and main dialogs at 375, 1024 and 1280px, light theme) are byte-identical before and after the change.
* [Checks run](/findings/01MAEFJ5J9YWG4NYBCMYM40S68.md) - - `pnpm check`: 0 errors.
* [Why the previous comparison missed the split](/findings/01MAEGP8JDFGCJSPNW3KHVMR4G.md) - The earlier round had already added the wrap class to the chips, so the "before" screenshots showed the split too.
* [Measurements after the fix](/findings/01MAEGP8JFQAYZ790731P0TRY7.md) - - **Ordinary names:** 83 states each at 360px and 375px touch (light and dark), 768px touch (dark) and 1280px (light), covering routes, dialogs, sheets, menus, chips, nav, buttons and Select triggers.
* [Checks run](/findings/01MAEGP8JHZBZ0N451X1TAGBK6.md) - - `pnpm check`: 0 errors.
* [The shared e2e login helper expected `/`](/findings/01MAEHC6DGPG4TAK445P49S1EJ.md) - `e2e/sw.ts` asserted `toHaveURL('/')` after login, which made 6 specs fail until it was changed to `/plan`.
* [Bottom-bar labels share a baseline](/findings/01MAEHC6DJ10Y4P5716WFJSPGZ.md) - The "Mehr" trigger now has the same 32px icon box as the links; all five label bottoms measured equal at 360px and 375px.
* [The bottom nav grid has a sixth child](/findings/01MAEHC6DM7A9KZRPJ62JGVKM1.md) - MoreMenu renders its hidden logout form inside the nav grid, so a checker script that walks the nav's children finds a form after the "Mehr" button.
* [A toast is a list item too](/findings/01MAEJSXPMT7X32JN6S6TWBMFN.md) - Sonner toasts are `li` elements.
* [sw-freshness "sheet keeps unsaved input" has a latent click race](/findings/01MAEJSXPN2PHHRHT1X9H1VE74.md) - With `workers: 1` (tried, then reverted) it failed 3 of 3 full runs: the database showed its note saved on the golden path's lunch item, not on the fixture's dinner item.
* [Menu items must hand focus back before opening a sheet](/findings/01MAEJSXPQE5FA1GN7GBFAR5YX.md) - Opening the assign sheet from a dropdown item left focus on `body` after closing.
* [Finding unused `de.ts` keys by grep gives false results](/findings/01MAEKB14ZDBM7YMMHGJSJPK3F.md) - Keys are read through aliases (`const s = de.data`), dynamic indexes (`s.modes[m]`), templates (``t(`search.${key[state]}`)``) and property chains that Prettier splits across lines (`{de.stats\n.mostEatenTitle}`).
* [An older decision says no apple-touch-icon and should be superseded](/findings/01MAEKB153V5QS7B16EAC0GSDJ.md) - `prep knowledge find ios` returns decision 01MAC29TXVX8QX5SZKNWQP1DD0 ("Installable PWA targets Android only ...
* [All static files are precached and the new icon is already public](/findings/01MAEKB156VWWPEQCPP08GYA0F.md) - The service worker precaches `$app/manifest` `assets`, so the icon needed no list change, and `/apple-touch-icon.png` was already in the public files of `route-guard.ts`.
* [A server hook failure can be reproduced by dropping the database under a running build](/findings/01MAEKB159Z5DGG8PCP32V4ZN0.md) - With a logged-in session, the auth hook's session lookup fails and SvelteKit serves `src/error.html` with status 500.
* [UX 2 added no plural address, English text, formatters or unused keys](/findings/01MAEKB15CG3NEPBNVWKABJD2T.md) - Checked on the merged tree with the plural-address grep, the `Intl.`/`toLocale` grep and the unused-key sweep.
* [SvelteKit trims stacks before handleError](/findings/01MAEKRB53N2388V5S7C8A1WZN.md) - Kit's `fix_stack_trace` rewrites `error.stack` along the cause chain and cuts trailing library frames.
* [Test databases are safe for parallel runs](/findings/01MAEKRB5B6FRNZJMHDZR4ZP56.md) - The global teardown only drops databases with its own run's random prefix, so I ran the full unit suite.
* [Import and meal save collided without a shared lock](/findings/01MAEMBQ4QCD639BQK5BDCJ4EY.md) - The save held the meal row and inserted a tag, while an overwrite import had inserted that tag and then needed the meal (40P01); the plain inserts also raised 23505 on tag and category names.
