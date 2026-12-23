---
type: decision
title: '`FilterPanel` has no text input any more'
description: The minutes field was its only one, so the `enterkeyhint` prop went too.
date: "2026-12-23"
issue: 01MAHCQKFX0B31SRVTYZZ8KSTF
scope:
  - src/lib/components/app/filter-panel.svelte
  - src/lib/url-filters.svelte.ts
---

`urlFilters().inputs` now holds only `q`, which the library page binds itself.
