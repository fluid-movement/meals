---
title: 'Svelte state bugs: unsaved input, search URL sync, LikeButton, tags dialogs, request dates'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACFJ63VBZSEYC7GYBDP0K1Z
  - 01MACG9D04V2JTPGGG3CYZBDMA
  - 01MACF6J8EADEYJ3HZ7A5257SG
tags:
  - svelte
priority: high
---

Fix the Svelte state bugs found by the Svelte audit: state that ignores refreshed data, state that discards what the user typed, a non-idempotent like toggle, and two small tags/requests issues. Any `invalidateAll` (form actions, focus revalidation, another user's change) must never discard what the user is typing, and inputs must always reflect the URL they belong to.

**1. Keep unsaved input (audit CONFIRMED BUG 3, LIKELY BUG 7).**
- Plan item sheet `src/lib/components/plan/item-sheet.svelte`: an `$effect` seeds `note`/`cookId` from `item`, which `plan-board.svelte` derives with `items.find(...)`; every reload of `data.items` creates a new object and overwrites the user's edits. Expected: seed only when the sheet opens or the item id changes (key on `open` and `item.id`, read the rest via `untrack`). While open, refreshed data does not touch local edits; after save or close-and-reopen the fields show the stored values. Keep the seed-on-open logic isolated in one small block: 01MACF3WDS2QAQSMDATJ6AGNB7 later adds the reorder buttons to this sheet and 01MACFTT1TP04MNENQJD03RW25 adds undo to its remove action.
- `assign-sheet.svelte` resets date/slot/cook when `today` refreshes on focus while open; apply the same "seed on open" fix.
- `src/routes/meals/new/+page.svelte` and `src/routes/meals/[id]/edit/+page.svelte` wrap `MealFields`/`TagPicker` in `{#key values}` with `values = form?.values ?? data.values`, so any invalidation rebuilds the form from server data, losing typed text, chosen tags and pasted URLs. Expected: re-key only when the form identity really changes (a failed submit returns new `form.values`, or a different meal id). Server-side validation errors still repopulate the form with the submitted values.

**2. Search and surprise inputs follow the URL; debounce is safe (audit CONFIRMED BUGS 4 and 5).** This issue owns all search debounce logic.
- `src/routes/search/+page.svelte` (`q`, `maxMinutes`) and `src/routes/surprise/+page.svelte` (`maxMinutes`) seed inputs once from `data.filters`. Repro: type "Suppe" on `/search`, click the "Suche" nav link: the input still shows "Suppe" while the results are unfiltered; back/forward shows the same mismatch. Expected: whenever `data.filters` changes because the URL changed (nav link, back/forward, reset), the inputs show the URL values; typing still updates the URL after the debounce without the input jumping or losing the cursor.
- The debounce `timer` has no cleanup: typing and clicking another nav item within 300ms throws `filters.inc is not iterable` and can navigate back to `/search`. Expected: the pending timer is cleared on destroy and never navigates once the user left the page.
- Enter applies the query immediately (today Enter calls `clearTimeout` then re-arms the 300ms debounce). Add `enterkeyhint="search"` to the /search and /surprise query inputs.
- If the debounce/URL logic is extracted into a helper, both pages share it.

**3. LikeButton sends the desired state (audit LIKELY BUG 6).** `like-button.svelte` sets `optimistic = !liked` while `src/lib/server/like-action.ts` toggles on the server, so a fast double tap sends two toggles. Expected: the form sends `liked=1` or `liked=0`; the server sets that state idempotently (`insert ... on conflict do nothing` / delete), scoped to the user's household. The optimistic value is the desired state of the latest tap; after `update()` the button shows the server value. Fixed German label (e.g. "Gefällt mir"), state only via `aria-pressed` (no label switching). Icon is the lucide `Heart` (filled when pressed); tap target at least 44px. Same on `/meals` and `/meals/[id]`.

**4. Tags page error and dialog polish (audit MINOR).** `src/routes/tags/+page.svelte`: a failed action both toasts and shows a persistent inline `form.error` banner (around line 67). Expected: one error surface: errors inline in the open dialog next to the failing field; a toast only for actions without a dialog; this issue removes the page-level banner (so the shadcn issue does not convert it to an `Alert`). After success, `dialog = null` empties the dialog before the close animation ends. Expected: keep the last content rendered until the close animation finishes (separate `open` flag from the payload; clear the payload after close).

**5. Request dates in a fixed time zone (audit MINOR).** `src/routes/requests/+page.svelte` formats `requested_at` with `Intl.DateTimeFormat('de-DE', { dateStyle: 'medium' })` without `timeZone`, so SSR and hydration can render different days near midnight. Expected: a timestamp formatter in `src/lib/i18n/format.ts` taking an explicit time zone; the zone is the app's `APP_TIMEZONE` (validated in `src/lib/date.ts`), passed to the client through root layout data so SSR and hydration use the same value; never the runtime default or a hard-coded zone. This issue owns the helper; the German tidy-up issue reuses it for the other formatters.

German UI with informal "du"; no emojis; lucide icons only.

## Open questions
