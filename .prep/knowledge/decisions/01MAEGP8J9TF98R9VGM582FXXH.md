---
type: decision
title: Category merge row stacks on phones
description: In the category dialog the "Zusammenführen" button left the Select so little room that "Küche" was cut off at 360px and "Hauptzutat" at 375px.
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
scope:
  - src/routes/tags/+page.svelte
---

The row is now `flex-col sm:flex-row`. This was not a split word, but the same check found it.
