---
type: decision
title: Options in Select and Combobox lists wrap instead of widening the list
description: '- Select.Content is capped at `--bits-select-content-available-width`, and the Select.Item label wraps (it was `shrink-0 whitespace-nowrap`).'
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
scope:
  - src/lib/components/ui/select/*
  - src/lib/components/ui/command/command-item.svelte
---

- Command.Item got `min-w-0 wrap-anywhere`, which keeps the check icon inside the popover.
- At 375px a Select list with a very long option uses the full viewport width, wider than its trigger. It does not overflow.
