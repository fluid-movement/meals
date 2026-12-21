---
type: decision
title: Card radius token plus a `card-surface` utility, not Card.Root everywhere
description: '`@theme inline` defines `--radius-card: 1.5rem` (24px, used as `rounded-card`) and `--radius-card-inner: 1rem` (`rounded-card-inner`).'
date: "2026-12-21"
issue: 01MACF3WDS2QAQSMDATJ6AGNB7
scope:
  - src/routes/layout.css
  - src/**/*.svelte
---

A single `@utility card-surface` in `layout.css` sets the radius, a 1px border, the card background and text colour, and `p-4`. All the hand-rolled `rounded-3xl border bg-card p-3/p-4` cards now use it: day card, meal list item, requests, tags rows, stats, settings/data, tag picker, and the empty-day wrapper. `Card.Root` uses `rounded-card` and a real `border` instead of `ring-foreground/10`, and the page-level `rounded-3xl` overrides on it were removed.

Why a utility rather than `Card.Root`: these surfaces are `li`, `a`, `section` and `fieldset` elements with their own flex layouts, and `Card.Root` brings vertical gap and padding they don't want. The utility sets no border colour (the base layer's `border-border` does that), so `border-2 border-primary` on today's card still wins; I checked this in the browser.

Tinted accent panels (tags, meals/new, the archived banner) and the `<details>` in meal-fields use `rounded-card` directly. `rounded-3xl` remains only on `empty-state.svelte`, the surprise result hero and its image, and the meal detail hero image.
