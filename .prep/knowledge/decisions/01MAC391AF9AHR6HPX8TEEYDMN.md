---
type: decision
title: Theme
description: Warm cream background, tomato primary, mint secondary, sunny-yellow accent, purple-tinted dark mode that keeps the same hues.
date: "2026-12-21"
issue: 01MABZWYW3V3STX5AE26DM95KB
scope:
  - src/routes/layout.css
---

Radius 1.25rem. Display font Fredoka Variable (`--font-display`, applied to h1–h3) with Figtree body. `.press`, `.wobble` and `.bob` utilities; a `prefers-reduced-motion` block neutralises all animation and transition. I measured WCAG contrast for every foreground/background pair in both modes with a script (oklch → sRGB): all ≥ 5.4:1. Muted text on background and card, and destructive on background and card, are also ≥ 6:1.
