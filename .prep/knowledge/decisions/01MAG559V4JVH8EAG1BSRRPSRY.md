---
type: decision
title: Extras toggle is a chevron in the day header
description: '"Frühstück & Snack" is a ghost `icon-touch` button (`icons.expand`, rotated when open, `aria-label` plus `aria-expanded`) next to the "Heute" badge, so it costs no row.'
date: "2026-12-23"
issue: 01MAFKTZDECWM32E0XGSMP8T64
scope:
  - src/lib/components/plan/day-card.svelte
---

No new icon concept was needed. The label stays the same in both states, so `de.plan.hideExtras` is removed. The look is a default, not confirmed by the user.
