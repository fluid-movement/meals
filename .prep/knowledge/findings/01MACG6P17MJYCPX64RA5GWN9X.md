---
type: finding
title: 'CONFIRMED BUG 3 (medium): planner item sheet drops unsaved input when page data refreshes'
description: 'Where: src/lib/components/plan/item-sheet.svelte:34-38.'
date: "2026-12-21"
issue: 01MACF4H3V5G146HCSZTHZZY3N
---

`$effect(() => { if (!open || !item) return; note = item.note ?? ''; cookId = ...; })` depends on `item`, which `plan-board.svelte:51` derives from `items.find(...)`. Any reload of `data.items` replaces the object identity, so the effect re-runs and overwrites what the user is typing.
Repro (SW blocked): open an item, type a note, dispatch `focus` (the layout's focus handler calls `invalidateAll`). Textarea went from "meine unfertige Notiz" to "". Also triggers after another user's change reaches this tab and on any `invalidateAll`.
Fix direction: seed once on open (`untrack(item)`), or key the effect on `item.id` and `open` only.
