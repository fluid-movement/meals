---
type: decision
title: The plan board closes a vanished item's sheet; the sheet's `busy` is bindable
description: An effect closes the sheet when `activeItem` turns null, but not while one of the sheet's own actions is in flight.
date: "2026-12-22"
issue: 01MAERJX7AXHBMKCSR1ZF4V3BV
scope:
  - src/lib/components/plan/plan-board.svelte
  - src/lib/components/plan/item-sheet.svelte
---

It stays silent if the item's date is no longer on screen (browser back to another week is not a removal), and if a toast with the same text is still active (an own save on a partner-removed item already showed it via `planForm`).
