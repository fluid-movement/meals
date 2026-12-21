---
title: Contrast fixes and a theme switch
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACFTTVEK8NREWNKBWVCKG20
tags:
  - ui
---

Contrast values are computed from the `layout.css` oklch tokens (approximate, ±0.3).

**L2.**
- Light: empty-slot marker `text-muted-foreground/70` (`src/lib/components/plan/day-card.svelte:138`) ≈ 2.5:1; it is the only empty-slot cue. Expected: at least 4.5:1 (drop the `/70` or use a darker token).
- Light: default Button hover `hover:bg-primary/80` with white text ≈ 2.9:1 (`src/lib/components/ui/button/button.svelte:10`). Expected: hover keeps at least 4.5:1 (e.g. darker hover via a token instead of opacity).
- Light: input and card borders ≈ 1.3–1.4:1 on the cream background (`--input oklch(0.87 0.05 70)`, `--border` in `src/routes/layout.css`). Expected: control boundaries at least 3:1 (WCAG 1.4.11).
- Dark: `text-destructive` on `bg-destructive/10` ≈ 4.0:1 (`src/routes/login/+page.svelte:66`, `meal-fields.svelte:153`, `src/routes/tags/+page.svelte:67`); destructive Button variant on `/20` is worse. Expected: at least 4.5:1 for text in both.
- Fix through theme CSS variables in `layout.css` and shadcn variant classes, not per-component colour literals.

**L3.** `mode-watcher` is mounted (`src/routes/+layout.svelte:57`) and `src/app.html:9-17` reads `mode-watcher-mode`, but nothing calls `setMode`. Expected: a theme choice (Hell / Dunkel / System) in the "Mehr" menu using lucide `Sun`/`Moon`/`Monitor` icons, persisted by mode-watcher; 44px items; German labels from `de.ts`.

Keep the playful palette; no emojis.

## Open questions
