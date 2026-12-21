---
title: Confirm or undo destructive actions
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
tags:
  - ui
---

**M3.** Some destructive actions run immediately (tag delete and meal archive already use a Dialog, which is the reference):
- Planner item removal `src/lib/components/plan/item-sheet.svelte:115-130`.
- Wish removal `src/routes/requests/+page.svelte:95-111` (icon button, 44px).
- Import with `overwrite` mode and full backup import on `src/routes/settings/data/+page.svelte:148-160` (mode radios) and `:229-231` (import button): overwrites existing meals with no confirmation and no warning next to the button. If the app-level backup import has been removed by then, only the overwrite path applies.

Expected:
- Planner remove and wish remove: remove immediately but show a sonner toast "… entfernt" with a "Rückgängig" action that restores the item (same slot/position, same wish); or a confirm Dialog if undo is not feasible server-side. Pick one pattern and use it for both.
- Overwrite import (and backup import if it still exists): a shadcn `Dialog` confirmation with a clear German warning (what gets overwritten), a destructive confirm button and "Abbrechen"; plus a short warning text shown next to the button when overwrite mode is selected.
- German, informal "du", strings in `de.ts`. Buttons at least 44px, mobile-first at 375px. No emojis; lucide icons only.
- If undo needs a server action, it ships with a Vitest `server` test (restore puts the item back, household-scoped).

## Open questions
