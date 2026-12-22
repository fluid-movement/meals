---
type: decision
title: '"No category" Select sentinel is `none`, read back by `categoryIdOf`'
description: A Select item cannot be empty, so `NO_CATEGORY = 'none'` is the "Ohne Kategorie" item.
date: "2026-12-22"
issue: 01MACFTT7Z79H87BZB5NSTRG7C
scope:
  - src/lib/category-choice.ts
  - src/routes/tags/+page.server.ts
  - src/lib/components/meals/tag-picker.svelte
  - src/routes/tags/+page.svelte
---

The rename-tag Select posts it as `category_id`, and the `renameTag` action maps it to null with `categoryIdOf()`; an empty value still maps to null too. A unit test is in `src/lib/category-choice.spec.ts`. The trigger label always comes from the options list: a `<span data-slot="select-value">` with the label, never the raw value.
