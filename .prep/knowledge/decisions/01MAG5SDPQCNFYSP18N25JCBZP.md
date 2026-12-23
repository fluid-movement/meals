---
type: decision
title: FilterPanel keeps each page's wording and small differences
description: '`labels` takes `de.search` or `de.suggest`; a hint shows only if the labels have it.'
date: "2026-12-23"
issue: 01MAFKTZPJ3G0EM0QWNYSA1TEF
scope:
  - src/lib/components/app/filter-panel.svelte
---

`groupHeadings` (search only) and `enterkeyhint` keep both pages as they were. The panel renders without a wrapper, into the page's flex column. The minutes field's id is now `filter-minutes` on both pages.
