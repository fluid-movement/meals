---
type: decision
title: Long names are handled in the shared components, not per dialog
description: '- Dialog.Content is now `grid-cols-1` (`minmax(0,1fr)`).'
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
scope:
  - src/lib/components/ui/dialog/*
  - src/lib/components/ui/sheet/sheet-content.svelte
---

Its implicit `auto` column grew to the longest unwrappable content, which pushed the header and its title under the close button.
- Dialog.Content and Sheet.Content set `wrap-anywhere`, which titles, descriptions and rows inherit. `break-words` is not enough, because it does not reduce the min-content width that flex and grid items are sized by.
- Dialog.Title went from `leading-none` to `leading-tight`, so wrapped titles do not touch.
- The merge dialog markup is unchanged: its Combobox trigger truncates with an ellipsis, and the description above shows both names in full.
