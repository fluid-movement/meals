---
type: decision
title: Generated English strings go through de.ts
description: The only English defaults the CLI generated were in `command-dialog.svelte` ("Command Palette", "Search for a command to run...").
date: "2026-12-22"
issue: 01MACFTT7Z79H87BZB5NSTRG7C
scope:
  - src/lib/components/ui/command/command-dialog.svelte
  - src/lib/i18n/de.ts
---

They now default to `de.command.title`/`de.command.description`. The new de.ts strings are:
- `combobox.placeholder`/`search`/`empty`
- `command.title`/`description`
- `tags.mergeSurvivorSearch` ("Tag suchen …")
- `tags.mergeSurvivorEmpty` ("Kein Tag gefunden.")

Generated select, radio-group and command parts use lucide icons (chevron, check, circle, search).
