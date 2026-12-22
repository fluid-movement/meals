- 2026-12-21T14:24:36Z edited by claude-code: depends_on

- 2026-12-21T14:43:27Z edited by claude-code: title, requirement

- 2026-12-21T14:43:37Z edited by claude-code: depends_on

- 2026-12-21T19:31:48Z edited by claude-code: depends_on

- 2026-12-21T20:33:34Z claude-code: Also fix the English 'Easy peasy' effort chip label on /surprise (found by the icons checker) and any other non-German strings.

- 2026-12-22T09:34:42Z claude-code: Minor (from page UX 1 check): a failure inside the server hook (e.g. session lookup fails) shows SvelteKit's unstyled fallback 500 without a way back; add a German src/error.html matching the app.

- 2026-12-22T09:40:40Z edited by claude-code: depends_on

- 2026-12-22T09:40:40Z claude-code: Run in parallel with page UX 2 (user asked to parallelize): own worktree, rebased onto UX 2 before merge; text tidy-up items redone on the rebased tree.

- 2026-12-22T10:04:20Z claude-code: Implemented, ready for check: Implemented the final polish (formatters, singular "du", unused strings, German file picker, iOS install tags and icon, toast safe area) plus the orchestrator's extra German `src/error.html`, then merged `main` (Page UX 2) and redid the text sweep. The work is in `/Users/andre/coding/web/meal-inspo-wt/g`: the merge is resolved, staged and not committed. Changed by this issue: `src/app.html`, `src/lib/i18n/de.ts`, `src/lib/i18n/format.ts`, `src/lib/i18n/format.spec.ts`, `src/routes/+layout.svelte`, `src/routes/meals/[id]/+page.svelte`, `src/routes/settings/data/+page.svelte`, `src/routes/stats/+page.svelte`. New: `src/error.html`, `static/apple-touch-icon.png`. Checks on the merged tree: - `pnpm check`: 0 errors, 0 warnings. `pnpm lint`: clean. - Vitest, `src/lib/i18n`, `no-emoji`, `request-button`, `route-guard`, error page: 44 tests passed. The full unit suite and `pnpm test:e2e` were not run (orchestrator instruction). - Built app on port 4611 with a throwaway database (dropped, server stopped), en-US, 375px: the file picker works with Page UX 2's confirms (backup restore into an empty household; skip mode without a dialog; overwrite with dialog, cancel keeps the file, confirm updates and resets; the same file can be picked again). No "Choose File", no console errors or warnings. - `rg "Intl\.|toLocale" src/routes src/lib/components` and the plural-address grep on `de.ts` return nothing. Checks before the merge, same method (not repeated after it): - Vitest, `src/lib/i18n`, `no-emoji`, `src/lib/sw`, `route-guard`, error page: 133 tests passed. - The four apple tags are in the `/login` HTML; `/apple-touch-icon.png` returns 200 (file is 180x180 8-bit RGB, no alpha). - Picker button 44px high; keyboard Enter and the `Datei` label both open the chooser; a long filename wraps without horizontal overflow; light and dark. - The toaster style has `max(1rem, env(safe-area-inset-top))` for both offsets. - With the database dropped under the running server, `/meals` returned 500 with the new German error page in both colour schemes.

- 2026-12-22T10:04:20Z claude-code: Problems: - Only `apple-mobile-web-app-capable` was added, as the brief says. Chrome can log a deprecation warning asking for `mobile-web-app-capable` too; none appeared in the headless runs. - Not checked: the toast position under a real notch, and the iPhone home-screen install (user check, criterion 7). - `pnpm test:e2e` and the full unit suite are still to be run.

- 2026-12-22T10:05:58Z claude-code: gate 7988adbd929aa227a4119e2b7fa93fcbb5e33916 covers 7988adbd929aa227a4119e2b7fa93fcbb5e33916: 0
