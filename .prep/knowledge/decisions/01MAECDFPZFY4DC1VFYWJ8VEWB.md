---
type: decision
title: Day-card header layout
description: '- The day link is `flex min-h-11 items-center`, with an inner `flex-wrap items-baseline` span so weekday and date keep their shared baseline.'
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
scope:
  - src/lib/components/plan/day-card.svelte
---

- The "Heute" Badge is `shrink-0`.
- The slot add buttons are `<Button variant="ghost" size="icon-touch" class="press text-muted-foreground">`.
