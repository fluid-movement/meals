---
type: decision
title: Day-card add-slot chips lost their aria-label
description: 'I did this as the brief asked: the chip''s name is now its visible slot name (e.g.'
date: "2026-12-21"
issue: 01MACF6J8EADEYJ3HZ7A5257SG
scope:
  - src/lib/components/plan/day-card.svelte
---

"Mittagessen"), with Plus and the slot icon aria-hidden. The slot-header "+" icon buttons keep their German `aria-label` "Zu {slot} hinzufügen", which golden-path uses at the default desktop viewport.
