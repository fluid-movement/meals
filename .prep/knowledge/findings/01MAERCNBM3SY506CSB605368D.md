---
type: finding
title: Coverage
description: '- **Route scan:** overflow, tap targets, labels, native selects, emojis, duplicate ids and console output, on all pages including 404s, a 75-character single-word name and a 140-character name.'
date: "2026-12-22"
issue: 01MACH4NXCETDM2QMG1ZQTGHKJ
---

Under dev, all pages at both widths and themes with the worker blocked. An empty household was scanned in production.
- **Scan result:** no overflow, no native select, no emoji and no hydration warning. The only console errors were the expected 404s. Icon buttons are 44px on touch and 36px with a mouse, which a comment in `button.svelte` says is deliberate.
- **Flows:** login, meal create/edit/heart/archive/restore, wish, plan (add, quick create, reorder, note and cook, copy, move, remove, undo), history, search, surprise, tag and category changes, stats, theme and logout. Production ran at 375 light and 1280 light with the worker on, and at 375 dark and 1280 dark with it blocked; dev at 375 dark and 1280 light. Changes appeared without a reload.
- **Flow steps that failed:** "surprise" in two production runs and "stats" in one, because my runs had used up the suggestion pool (Medium 4). My search-to-plan step had a faulty check; I repeated it separately on production at 375 and 1280, and it works.
- **Checked once, on production:** import in all three modes, both exports, backup restore, offline reading, banner on and off, link prefill, clipboard paste, share target, duplicate warning, menu and sheet keyboard focus, and a device in another time zone.
- **Logout:** the data caches were empty afterwards in all six runs.
