---
type: decision
title: Theme choice uses mode-watcher's setMode/userPrefersMode in a radio group
description: The choices are a `DropdownMenu.RadioGroup` under the heading "Darstellung", with items Hell / Dunkel / System (lucide Sun/Moon/Monitor, `min-h-11`).
date: "2026-12-21"
issue: 01MACF3WDS2QAQSMDATJ6AGNB7
scope:
  - src/lib/components/app/more-menu.svelte
  - src/lib/components/app/nav-items.ts
---

The data is `themeChoices` in `nav-items.ts`, and the strings live in `de.nav`. mode-watcher persists the choice under `mode-watcher-mode`, which the `app.html` head script already reads.
