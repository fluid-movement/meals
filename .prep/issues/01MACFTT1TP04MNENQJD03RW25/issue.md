---
title: 'Page UX 2: row actions, undo and confirm, form accessibility'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACFJ63VBZSEYC7GYBDP0K1Z
  - 01MACF6J8EADEYJ3HZ7A5257SG
  - 01MACG9DCNRTREJD2JHVMMDQVF
  - 01MACF3WDS2QAQSMDATJ6AGNB7
  - 01MACFTT7Z79H87BZB5NSTRG7C
  - 01MAD1CY7J0SC1CDC9X4DB8N0W
  - 01MACFTTVEK8NREWNKBWVCKG20
tags:
  - ui
---

Page-level UX, part 2 (lists, destructive actions, forms): row actions that leave room for the meal name, undo or confirm for destructive actions, and accessible German form validation.

**1. Row actions in search and meal lists (H4, M7; measured).** On `/search` each row is `MealListItem` + like + request + assign, leaving ~110px for the name at 375px; request/assign are top-aligned while the heart is centered. Like/request buttons float outside the card on `/meals` and `/search`. On `/tags` the row actions sit in a `flex-wrap` parent and drop to a second line for longer names while the categories list uses `flex-nowrap`.
Expected: a row keeps at most like plus one primary action visible; secondary actions (request, plan/assign) move into a per-row overflow menu (shadcn `DropdownMenu`, trigger is a 44px icon button with lucide `EllipsisVertical` and a German `aria-label`). Actions are inside the card surface and vertically centered. The meal name gets at least 60% of the row width at 375px, with `min-w-0` and `[overflow-wrap:anywhere]`. Tags rows keep actions on the same line (`flex-nowrap`, name `min-w-0` wraps), like the categories list.

**2. Undo for planner item and wish removal (M3; user decision: undo toast, no confirm dialog).** Planner item removal (`plan/item-sheet.svelte`) and wish removal (`routes/requests/+page.svelte`) run immediately. Expected: they still remove immediately, then show a sonner toast "… entfernt" with a "Rückgängig" action that restores the item exactly (planner: same date, slot, position, note and cook; wish: same meal and original `requested_at`). Restore is a household-scoped server action/data function (e.g. re-insert from the removed row's values returned by the remove action), shipped with a Vitest `server` test.

**3. Confirm for overwrite imports (M3).** `/settings/data` offers import modes skip/merge/overwrite and handles both meal imports and full backup imports (the backup import exists). Overwriting runs without confirmation and without a warning. Expected: when mode is overwrite, or the file is a full backup (which replaces data), the import button opens a shadcn `Dialog` with a clear German warning of what gets overwritten, a destructive confirm button and "Abbrechen"; a short warning text appears next to the button while overwrite mode is selected. Dry runs need no confirmation.

**4. Form accessibility and validation (M8).**
- Error association: `meals/meal-fields.svelte` renders error ids for URLs, effort, prep minutes and others, but only the name input sets `aria-describedby`. Expected: every field with an error message references it via `aria-describedby` (combined with any hint id, e.g. the image hint).
- Native validation: `required` on name inputs (`meal-fields.svelte`, the tags dialogs) shows browser bubbles in the browser language. Expected: `novalidate` on these forms so the German server-side messages from `de.ts` show inline (keep `required` for semantics).
- Number fields get `enterkeyhint="done"`/`"next"`. (Search Enter handling is owned by 01MACG9DCNRTREJD2JHVMMDQVF.)
- Picker focus: `plan/meal-picker-sheet.svelte` focuses the search field on open, which opens the phone keyboard over a list meant for tapping. Expected: when `matchMedia('(pointer: coarse)').matches`, focus the sheet title instead (`onOpenAutoFocus`); with a fine pointer keep focusing the search field; focus still returns to the trigger on close.

**5. Specific error messages (L1).** `meals/request-button.svelte` and `routes/meals/[id]/+page.svelte` show `de.meals.notFound` ("Dieses Gericht gibt es nicht (mehr)") for every failure. Expected: not-found (404) keeps that text; network failures and other errors (500/validation) get specific German toasts.

German, informal "du", strings in `de.ts`; mobile-first at 375px; buttons use the touch variants from 01MAD1CY7J0SC1CDC9X4DB8N0W (44px); no native selects (shadcn Select/Combobox only); no emojis, lucide icons only.

## Open questions
