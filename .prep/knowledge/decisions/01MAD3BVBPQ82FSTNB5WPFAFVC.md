---
type: decision
title: EffortIndicator has a `decorative` mode
description: By default it is a `role="img"` span labelled `t('meals.effortLevel')`, which reads "Aufwand {n} von 3" (a new de.ts key), with `level` Flame icons that are each aria-hidden.
date: "2026-12-21"
issue: 01MACF6J8EADEYJ3HZ7A5257SG
scope:
  - src/lib/components/meals/effort-indicator.svelte
---

Where visible text next to it already names the effort, it is passed `decorative` so screen readers don't hear the effort twice. That covers the filter chips on search and surprise, the effort radios in the meal form and the detail page's pill, which shows "Etwas Arbeit". Meal list items use the labelled mode because the flames are the only effort cue in that link.
