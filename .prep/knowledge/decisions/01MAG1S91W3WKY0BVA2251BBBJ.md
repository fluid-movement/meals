---
type: decision
title: A closing sheet or dialog takes no taps
description: Busy ends with the answer, but the sheet stays about 200 ms while it animates out.
date: "2026-12-22"
issue: 01MAFKTYA266S2HBN9N63EZ79H
scope:
  - src/lib/components/ui/sheet/sheet-content.svelte
  - src/lib/components/ui/dialog/dialog-content.svelte
---

A second tap in that time planned the meal twice; the e2e test for the double tap shows it. `!` is needed because bits-ui sets `pointer-events: auto` inline.
