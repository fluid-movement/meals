Implementer: **opus**. A shared protocol with subtle order, used by every form.

Read first in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/proposal-r6.md`: section 4.1 completely, "Refresh" in 4.2 with its table, "Step 5, details" in section 8, N9 and N11 in section 3.

Working code (not in git; read it there), in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/w5-prototype/`: `submit-form.ts.txt`, `client.svelte.ts.txt`, `undo-toast.ts.txt`, `like-button.svelte.txt`, `rest.diff.txt` (layout, sheet, dialog, sonner, request button, item sheet), `foundation.e2e.ts.txt`; `README.txt` maps them to paths. It shows the state **after** the issue on saved pages. Leave out here: `savePage`, the check of the build and all that only it uses (`hasInput`, `wouldLose`, `loadAnew`, the undo toast's class and its callbacks `onAutoClose` and `onDismiss`). Its German texts are literals; they belong in `src/lib/i18n/de.ts`. Its versions of `plan-form.ts` and the tags page are only trial adaptations. The prototype is older than the clean-up issue: keep the heart's label with the meal's name, the button defaults and the sheet's classes as they are in the repo.

**E2e.** Of `foundation.e2e.ts.txt` take only the test `typed text survives a refresh …`; the other two belong to the issue on saved pages. Until then it runs with `serviceWorkers: 'block'` and without `expectControlled`, because today's worker would answer the failing request from its cache. Let the first two data requests through (today's focus check, then the refresh) and abort every later one. In `e2e/sw-freshness.e2e.ts` the test `the plan item sheet keeps unsaved input …` waits for a request with `x-sveltekit-invalidated`; wait for `/plan/__data.json` instead.

**1. Helper.** `src/lib/submit-form.ts` with `submitForm({ success, onsuccess, onfailure })` and `settle()`. No other options. Order: busy off, `onsuccess` and toast, refresh. `settle` never calls `update()`, never resets a form, and uses `applyAction` only to follow a redirect.

**2. Refresh.** `src/lib/sw/client.svelte.ts` takes over `src/lib/sw/client.ts`. Today's worker, banner and focus refresh stay until the issue on saved pages; the layout's `reload` calls the new refresh instead of `invalidateAll`. It asks for the page's data once and applies exactly that answer through `window.fetch`.

**3. All callers:** `src/lib/components/plan/plan-form.ts` goes, and with it the other hand-written `enhance` callbacks in `src/lib/components/meals/like-button.svelte`, `src/lib/components/meals/request-button.svelte`, `src/routes/meals/+page.svelte`, `src/routes/meals/[id]/+page.svelte`, `src/routes/tags/+page.svelte`, plus the undo toast (`src/lib/undo-toast.ts`) and the file sending in `src/routes/settings/data/+page.svelte` (it stays its own code but uses the same login message). The login page keeps its own form. The heart keeps a small callback of its own that calls `settle`: a second tap must not be dropped. The two meal forms keep their redirect and `src/lib/meal-draft.ts`.

**4. Actions** answer with `fail` and either `error` (one sentence, becomes a toast) or `errors` (by field name, only for wrong input in a named field). On the tags page `errors` is for renaming a tag, creating and renaming a category; everything else is `error`. Replace `error(404)` in the actions of `src/lib/server/like-action.ts`, `src/routes/meals/[id]/+page.server.ts` and `src/routes/meals/[id]/edit/+page.server.ts` by `fail(404)`; the ones in `load` stay.

**5. Sheets.** The forms in `item-sheet.svelte`, `meal-picker-sheet.svelte` (both in `src/lib/components/plan/`) and `src/lib/components/assign-sheet.svelte` are created when the sheet opens, with a snapshot of their entity; the seeding effects go. When the partner deleted the item meanwhile: message, then the sheet closes, as today (default, not confirmed by the user).

**6. Toasts over a sheet.** `pointer-events: auto` on the toaster; `sheet-content.svelte` and `dialog-content.svelte` under `src/lib/components/ui/` ignore outside taps on it, with one shared function in `src/lib/utils.ts`.

**Must survive:** the last tap on a heart wins; server and network errors are told apart; `noteNotSaved` and `alreadyRequested`; the duplicate hint with the typed input kept; unsaved input during a focus refresh. Texts that change: no answer and 502 to 504 (wording in the table of 4.1).

`src/lib/components/meals/request-button.svelte.spec.ts`, `src/lib/components/action-errors.svelte.spec.ts` and `src/lib/components/plan/plan-board.svelte.spec.ts` mock the old callbacks and change here. `onbusy` and `itemBusy` go. The case where data refreshes before the answer to an own removal is dropped; the spec checks instead that the sheet closes on the answer, before the refresh, without the message.

**Known limit until the next step:** today's worker can answer a failed refresh with an old copy, so a heart may briefly show the old state during a server failure.

**Not here:** text limits and the shared reader for form fields (own issue).

**AGENTS.md:** every form uses `submitForm` (the heart calls `settle` itself); actions answer with `fail` and `error` or `errors`; never `update()`.
