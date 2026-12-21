---
type: decision
title: Meal form transport for tags
description: The picker posts one hidden `tag` field per chosen tag, as JSON `{id|null, name, category_id|null}`.
date: "2026-12-21"
issue: 01MABZ24RMC5VX40HXJB0CD22Y
scope:
  - src/lib/server/meal-form.ts
  - src/lib/components/meals/tag-picker.svelte
  - src/routes/meals/**
---

`readPickedTags` parses them. `applyPickedTags` creates the new ones via `createTag`, which resolves names and aliases first, then calls `setMealTags` to replace the meal's tags. A failed validation echoes `picked` back, so new tags that are not yet created survive. Tags are applied after `createMeal` or `updateMeal`, not inside their transaction. A forged foreign id then leaves the meal saved without tags.
