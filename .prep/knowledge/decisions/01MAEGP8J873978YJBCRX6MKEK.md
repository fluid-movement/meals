---
type: decision
title: Effort chips wrap between flames and label
description: '- The chips got `flex-wrap content-center gap-y-0 py-1`.'
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
scope:
  - src/lib/components/meals/meal-fields.svelte
---

Text stays 14px and every chip is 48px tall. Only "Kochprojekt" uses two lines at 360px and 375px.
- `flex-wrap` is set here and not in the shared chip class, where it would put a chip's icon on its own line next to a long tag name.
