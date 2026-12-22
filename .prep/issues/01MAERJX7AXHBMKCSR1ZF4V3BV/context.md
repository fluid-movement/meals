**Footprint (parallel worktrees, stay inside it):** `src/lib/i18n/de.ts` and `README.md` (this issue OWNS both; README only if a described behaviour changes), `src/lib/components/plan/plan-board.svelte`, `src/lib/components/plan/item-sheet.svelte`, `src/routes/settings/data/+page.svelte`, `src/lib/components/meals/request-button.svelte` and its spec, `src/routes/tags/+page.svelte`, `src/lib/components/app/combobox.svelte`, `src/lib/components/app/empty-state.svelte`, `src/routes/+error.svelte` and `src/routes/error-page.svelte.spec.ts`, `src/lib/components/ui/sonner/sonner.svelte` or the `Toaster` line in `src/routes/+layout.svelte`, new specs next to the code, `e2e/sw-freshness.e2e.ts` only if a locator breaks.
Do NOT edit the meal form pages, `tag-picker.svelte`, `action-errors.ts`, `undo-toast.ts`, or the search and surprise pages: parallel issues own them. Items 5 and the effort part of 7 are therefore changes of existing texts in `de.ts` only (`suggest.emptyTitle`, `suggest.emptyText`, `suggest.effort`, `search.effort`); do not rename or remove keys used by those files.

- **Item sheet:** `activeItem` in `plan-board.svelte` is looked up in fresh data and becomes null. Own remove and move close the sheet in `onsuccess` before the data refreshes. A focus refresh can land while your own remove is still in flight: no message then (`busy`). Show the message once.
- **Wishes form:** `planForm` has `onbusy`; copy the pattern of `rediscover-strip.svelte`.
- **Import:** the browser refuses to read a picked file that changed on disk (inferred in the audit, confirm it). Keep the `File` and read it in its own `try` before the `fetch`, so a read error and a network error are told apart; do not cache the old content, or "Vorschau" would repeat the old errors. Reset the input's value after each pick so the same path fires `change` again; the shown file name comes from `file`. The same check protects "Importieren" after a preview. Keep the redirect to `/login`.
- **Wish note:** the action returns `{ requested: 'exists' }`; the form calls `update({ reset: true })`. The hidden button in the row menu uses the same component without a note.
- **Toaster:** svelte-sonner has `containerAriaLabel`; it appends the hotkey ("alt+T") itself, which may stay.
- **Error page:** `EmptyState` renders an `h2` and is used below an `h1` elsewhere: make the level a prop, default `h2`.
- **Tag buttons:** `e2e/sw-freshness.e2e.ts` finds the button by `de.tags.rename` (substring match), so keep that word in the label. Visible button texts in the dialogs stay.
- Restoring a backup sets cook and requester to null by decision 01MAC1VAKEFZEBC54NQS4NW6VX; only the hint changes.
- Informal "du", no emojis, all texts in `de.ts`.

Route: sonnet.
