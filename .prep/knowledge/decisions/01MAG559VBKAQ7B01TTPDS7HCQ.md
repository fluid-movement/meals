---
type: decision
title: Compact spacing applies to the collapsed card only
description: '`gap-2` when collapsed, `gap-3` kept for the full card (desktop grid, day page), so those do not change.'
date: "2026-12-23"
issue: 01MAFKTZDECWM32E0XGSMP8T64
scope:
  - src/lib/components/plan/day-card.svelte
---

The add chips use `px-3` instead of `px-4` so two fit on one line at 375px. "Noch nichts geplant." stays.
