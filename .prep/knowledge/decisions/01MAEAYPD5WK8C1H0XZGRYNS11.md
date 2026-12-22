---
type: decision
title: 'Combobox: options keyed by id, search on the label only, no `name` in the tags dialog'
description: '`Combobox` is reusable and has bindable `value`, `onValueChange`, `id` (passed to `Popover.Trigger` so `<Label for>` works), and optional `name` (an explicit hidden input).'
date: "2026-12-22"
issue: 01MACFTT7Z79H87BZB5NSTRG7C
scope:
  - src/lib/components/app/combobox.svelte
---

Its German placeholder, search and empty texts default to `de.combobox.*`; the tags dialog passes `de.tags.mergeSurvivorSearch`/`mergeSurvivorEmpty`. The Command items use the option id as their value and the label as `keywords`. A custom `filter` matches the folded label (`normalizeName`) by substring, so typing never matches id characters, and "spaetzle" finds "Spätzle". After a pick it closes and focuses the trigger again. The merge dialog leaves `name` unset: the existing hidden `target_id` input, driven by `dialog.target`, still posts the value. The Popover content keeps its portal and `z-50`. Its height is `max-h-[min(24rem,var(--bits-popover-content-available-height))]`, and the list scrolls with `overscroll-contain`.
