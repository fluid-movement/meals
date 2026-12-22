---
type: decision
title: Select, Combobox, radio, toggle and Collapsible boxes are at least 44px everywhere
description: Select items and Command items have `min-h-11 text-base`.
date: "2026-12-22"
issue: 01MACFTT7Z79H87BZB5NSTRG7C
scope:
  - src/lib/components/ui/select/**
  - src/lib/components/app/combobox.svelte
---

Chips have `min-h-11`; the effort and Collapsible use `min-h-12`. No `pointer-fine:` reduction was added; desktop keeps the 44px rows. The Select content height is `max-h-[min(20rem,var(--bits-select-content-available-height))]` with `overflow-y-auto`. Its portal and `z-50` are unchanged.
