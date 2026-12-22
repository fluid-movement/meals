---
type: decision
title: The import file is read into memory on every send, and the input is emptied at once
description: '`file.arrayBuffer()` has its own `try`, so a read error (`de.data.errors.unreadable`, selection cleared) is told apart from a network error.'
date: "2026-12-22"
issue: 01MAERJX7AXHBMKCSR1ZF4V3BV
scope:
  - src/routes/settings/data/+page.svelte
---

Nothing is cached. `input.value = ''` right after picking makes the same path fire `change` again.
