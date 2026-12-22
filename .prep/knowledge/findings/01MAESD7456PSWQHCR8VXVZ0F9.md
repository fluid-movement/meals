---
type: finding
title: The meal picker sheet is taller than the phone screen, so the wishes cannot be reached
description: Pre-existing, in `src/lib/components/plan/meal-picker-sheet.svelte` (not in this footprint, not changed).
date: "2026-12-22"
issue: 01MAERJX7AXHBMKCSR1ZF4V3BV
---

Its `h-[85dvh]` loses against `data-[side=bottom]:h-auto` in `ui/sheet/sheet-content.svelte`. Measured at 375x800 with 13 meals and one wish: the dialog is 1319px high with its top at y=-519; title, search field and Wünsche section are off screen and cannot be scrolled into view. A follow-up issue is worth it (for example `data-[side=bottom]:h-[85dvh]`). Other bottom sheets that set a fixed height may be affected; `max-h-*` ones such as the item sheet are not overridden by `h-auto`.
