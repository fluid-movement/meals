---
type: decision
title: Empty-slot dash and quick-create sparkle
description: '- **Empty slot:** the "–" placeholder for an empty slot in the full (desktop and day) view is now an aria-hidden lucide Minus.'
date: "2026-12-21"
issue: 01MACF6J8EADEYJ3HZ7A5257SG
scope:
  - src/lib/components/plan/day-card.svelte
  - src/lib/components/plan/meal-picker-sheet.svelte
---

- **Quick create:** the ✨ on the meal picker's quick-create row is now Plus (`icons.add`), since that row creates a meal.
- **Stats:** the `'–'` shown for a null score on /stats is a data value, not an icon, so it stays.
