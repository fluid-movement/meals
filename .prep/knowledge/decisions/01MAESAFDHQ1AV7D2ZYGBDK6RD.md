---
type: decision
title: The duplicate warning's restore button keeps no input
description: '"Lieber das wiederherstellen" gives up the new-meal form for the other meal, and the login leads to that meal.'
date: "2026-12-22"
issue: 01MAERJX26TA7GYZNZZ6MK2HYB
scope:
  - src/routes/meals/new/+page.svelte
---

A kept draft would show up unexpectedly at the next visit to `/meals/new`. The action is recognised by `?/restore` at the start of its query, so a recipe link containing `/restore` does not count (changed after the browser runs; only `pnpm check` and `pnpm lint` were repeated).
