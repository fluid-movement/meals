---
title: Keep unsaved input when page data refreshes (plan item sheet, new/edit meal forms)
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACG9D04V2JTPGGG3CYZBDMA
tags:
  - svelte
priority: high
---

Any `invalidateAll` (form actions, the layout's focus revalidation, another user's change reaching this tab) must never discard what the user is typing.

**Plan item sheet (audit CONFIRMED BUG 3, medium).** `src/lib/components/plan/item-sheet.svelte:34-38`:
`$effect(() => { if (!open || !item) return; note = item.note ?? ''; cookId = ...; })` depends on `item`, which `src/lib/components/plan/plan-board.svelte:51` derives with `items.find(...)`. Every reload of `data.items` creates a new object, the effect re-runs and overwrites `note` and `cookId`. Repro (SW blocked): open an item, type "meine unfertige Notiz", dispatch a window `focus` event (`src/routes/+layout.svelte:37-40` calls `invalidateAll`); the textarea becomes empty.
Expected: seed `note`/`cookId` only when the sheet opens or the item id changes (key the effect on `open` and `item.id`, read the rest via `untrack`). While open, refreshed data does not touch local edits; after save or close-and-reopen the fields show the stored values.

**New/edit meal forms (audit LIKELY BUG 7).** `src/routes/meals/new/+page.svelte:20,43-62` and `src/routes/meals/[id]/edit/+page.svelte:19-20,45-49` compute `values = form?.values ?? data.values` and wrap `MealFields`/`TagPicker` in `{#key values}`. `data.values` is a new object on every load, so any invalidation re-keys and rebuilds the form from server data, losing typed text, chosen tags and pasted URLs. Latent today (neither page is on the SW allowlist and nothing invalidates there), but it breaks as soon as focus revalidation or an `invalidate` reaches these pages.
Expected: re-key only when the form identity really changes (e.g. after a failed submit returns new `form.values`, or a different meal id), not on every data reload. Server-side validation errors still repopulate the form with the submitted values.

German UI with informal "du"; no emojis.

## Open questions
