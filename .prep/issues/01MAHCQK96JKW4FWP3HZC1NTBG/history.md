- 2026-12-23T12:58:40Z claude-code: User (2026-12-23): mostly existing tags are selected, so the tag cloud is visible in the meal form with creation at the bottom; a new tag joins the cloud selected and is stored only when the meal is saved with it active. Tags page sorted by category; a tag links to the library filtered by it. Research subagent (sonnet) started, then refine and implement.

- 2026-12-23T13:00:34Z edited by claude-code: title, priority, requirement

- 2026-12-23T13:00:41Z claude-code: orchestrate: impl sonnet (clear brief, about five files), check sonnet, direct mode, B=7520bfe6485d2af1548115437687e9ae1d535e41

- 2026-12-23T13:08:25Z claude-code: Implemented, ready for check: The meal form shows every tag in an always-open cloud with one find-or-create field below it, the tags page is grouped by category and links into the library, and the library shows its tag filters as removable chips. The change is uncommitted in the working tree of `/Users/andre/coding/web/meal-inspo` (README, tag picker, `de.ts`, `tags.ts`, library and tags pages, and the three specs). Checks run: `pnpm check` (0 errors), `pnpm lint`, the touched Vitest specs (tag-picker, tags, tags-page, tag-groups, meal-draft, meals), and `playwright test search.e2e sw-freshness smoke golden` (14 passed). The full unit and e2e suites were not run. I looked at the production build at 375px and 1280px in both themes: no overflow, no console errors, targets of at least 44px on touch, and three existing tags plus one new one survived save and edit.

- 2026-12-23T13:08:25Z claude-code: Problems: - Criterion 6 (80 tags in 6 categories) was not tried by me; the browser look used only the fixture's few tags.

- 2026-12-23T13:09:45Z claude-code: gate f693ea1c4dbc7821717cdcbf704f143c37b82efb covers f693ea1c4dbc7821717cdcbf704f143c37b82efb: exit 0, 721 unit, 26 e2e incl. golden-path

- 2026-12-23T13:16:26Z claude-code: Check failed: 1. Minor: changing a tag's category on the tags page drops keyboard focus to `body` (`src/routes/tags/+page.svelte`, the per-category `{#each}`). The row is destroyed and rebuilt in the other group, so the dialog's return target is gone. Reproduced twice with the keyboard only (Asiatisch and Scharf to "Zeit"); a save without a category change keeps focus on the edit button. The next Tab lands on an unrelated row. It matters for keyboard and screen-reader users only; touch users see the row move and nothing else. It is new with the grouping. 2. Minor: removing a filter chip in the library drops focus to `body`, also when other chips remain (`src/routes/meals/+page.svelte`, the `tagFilters` list). Reproduced with Enter on the first of two chips; keyboard users lose their place.

- 2026-12-23T13:16:26Z claude-code: orchestrate: slip, two focus losses and the chevron's place go back to the same implementer (sonnet); checker asked about count 6 vs 3 hits and the active tab

- 2026-12-23T13:17:40Z claude-code: checker: counts match the library's hits for every tag, the screenshots had different data; the active tab is right

- 2026-12-23T13:18:37Z claude-code: Implemented, ready for check: Three fixes on top of f693ea1, uncommitted in `/Users/andre/coding/web/meal-inspo`: focus follows a tag to its new category, a removed filter chip hands the focus on, and the chevrons on the tags page line up. `pnpm check`, `pnpm lint`, the tags-page spec (9 passed; both new tests fail without the fix) and `search.e2e` (4 passed, with the new chip-focus steps inside an existing test) pass; the full suites were not run.

- 2026-12-23T13:21:21Z claude-code: gate 9a2697b: exit 1; check, lint, 723 unit ok, e2e 25 ok, 1 failed: undo.e2e.ts 'new build', page.reload collides with the app's own loadAnew (1 of 12 serial runs), not from this change; test fix by haiku, follow-up check by the same checker

- 2026-12-23T13:23:45Z claude-code: gate 034e5f2 covers 034e5f2 (and 9a2697b): exit 0, full suite incl. golden-path

- 2026-12-23T13:24:36Z claude-code: Check failed: 1. After a tag's category was changed, any later refresh of the tags page moves the focus to that tag's edit button and scrolls to it (`src/routes/tags/+page.svelte:57-62` and `:250`). `{@attach focusMoved(tag)}` runs again whenever `tag` gets a new object, which every refresh does, and `moved` is only cleared by the next `openDialog`. Reproduced: move "Voll 00" to "Zeit", type in "Neue Kategorie", fire a window focus: the focus leaves the input for "Tag „Voll 00“ umbenennen" and the page jumps from y 6326 to 4881. With nothing focused and the page scrolled to the bottom, the same refresh jumps back up too. On a phone, returning to the app would close the keyboard and scroll away. Likely fix: set `moved = null` once the new row has taken the focus (keeping the slow-refresh and dialog-close order working), with a test that refreshes a second time.

- 2026-12-23T13:27:22Z claude-code: Implemented, ready for check: Fixed on top of 034e5f2, uncommitted in `/Users/andre/coding/web/meal-inspo`: after a category change the focus moves to the tag's edit button once, and no later refresh pulls it back. `pnpm check`, `pnpm lint` and the tags-page spec (10 passed; three of them fail against HEAD's page) pass. A keyboard run at 375px on the production build moved a tag into a category and out again, and a later refresh left the focus and scroll in "Neue Kategorie". The full suites were not run.

- 2026-12-23T13:28:24Z claude-code: gate 8cca7e199f144f75cd283eeef019973784f9adb5 covers 8cca7e199f144f75cd283eeef019973784f9adb5: exit 0, full suite incl. golden-path

- 2026-12-23T13:30:41Z claude-code: route result: research sonnet 123k; impl sonnet 3 rounds 193k; test fix haiku 45k; check sonnet about 160k
