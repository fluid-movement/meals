---
type: decision
title: Badge got app variants and an `lg` size; Alert got app variants
description: 'To keep the existing look without colour overrides at call sites, I added theme-token variants following styling.md and customization.md: - **Badge variants:** `accent`, `muted`, `primary-soft`.'
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
scope:
  - src/lib/components/ui/badge/badge.svelte
  - src/lib/components/ui/alert/alert.svelte
---

- **Badge size `lg`:** `px-3 py-1 text-sm`, 16px icons, for the meal-fact, history, planned-date and import-status chips.
- **"Heute" badge:** uses the default Badge, which is the same primary pill at the same size as before. It fits the 375px day-card header.
- **Alert:** the generated destructive variant now uses `bg-destructive/10` with no border, matching the old error boxes. The radius is `rounded-card-inner`.
- **New Alert variants:** `info` (solid accent, for the backup notice) and `warning` (accent border on `bg-accent/30`, for the duplicate box on /meals/new).
