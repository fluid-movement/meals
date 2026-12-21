---
title: 'Design system 1: card surfaces, planner layout, contrast and theme switch'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACFJ63VBZSEYC7GYBDP0K1Z
  - 01MACF6J8EADEYJ3HZ7A5257SG
  - 01MACG9D04V2JTPGGG3CYZBDMA
  - 01MACG9DCNRTREJD2JHVMMDQVF
tags:
  - ui
---

Design system, part 1 (surfaces and colour): cards look squished, the desktop week grid is unusable, several colours fail contrast, and there is no way to pick the theme. Fix them through the theme tokens in `src/routes/layout.css` and shared components, not per-file overrides.

**1. Card radius vs padding (H1, measured; user decision: lower the radius on cards only).** `--radius` is 1.25rem (`layout.css:33`), `--radius-3xl` = radius*2.2 = 44px (`layout.css:117`), used with `p-3` (12px) on dense cards, so text and badges sit inside the arc (planner day card `plan/day-card.svelte`, the "Heute" badge collides with the corner on desktop; inner item rows `rounded-2xl` on `px-3 py-2` turn into pills). Same pattern in `plan/plan-board.svelte`, `meals/meal-list-item.svelte`, `plan/rediscover-strip.svelte`, `routes/requests/+page.svelte`, `routes/tags/+page.svelte`, `routes/stats/+page.svelte`, `routes/settings/data/+page.svelte`, `meals/meal-fields.svelte`, `meals/tag-picker.svelte`, `app/empty-state.svelte`, `routes/meals/new/+page.svelte`, and `Card.Root` overridden to `rounded-3xl` in `routes/meals/[id]/+page.svelte` and `routes/login/+page.svelte`.
Expected: a new card radius token in `layout.css` (about 28px or smaller) used by `Card.Root` (shadcn-svelte) or one shared surface component instead of ~15 hand-rolled copies; padding at least radius/2.5 (`p-4`/`p-5`). Global `--radius` stays, so buttons and fields keep their pill shape; `rounded-3xl` remains only on hero/empty-state surfaces. Inner item rows use a smaller radius than their card. The empty-day rediscover strip does not nest a second rounded card inside the day card.

**2. Desktop week grid (H2, measured).** `plan-board.svelte` switches to `lg:grid-cols-7` at 1024px despite the 240px sidebar; slot headings are truncated and item names wrap letter by letter because the reorder column eats width. Expected: seven columns only when each column is at least ~11rem wide (`2xl:` or auto-fit `minmax(11rem,1fr)`; horizontal scroll acceptable), fewer columns below; slot headings wrap instead of truncating; item names keep `break-words`.

**3. Reorder moves into the item sheet (user decision).** The up/down reorder buttons leave the day card and live in `plan/item-sheet.svelte` (lucide icons from 01MACF6J8EADEYJ3HZ7A5257SG, German aria-labels, 44px). Keep the sheet's seed-on-open block from 01MACG9DCNRTREJD2JHVMMDQVF intact.

**4. Contrast (L2; values computed from the oklch tokens, approximate).** Light: empty-slot marker `text-muted-foreground/70` in `day-card.svelte` ≈ 2.5:1 (the only empty-slot cue) → at least 4.5:1; default Button hover `hover:bg-primary/80` with white text ≈ 2.9:1 (`ui/button/button.svelte`) → at least 4.5:1 via a hover token instead of opacity; input and card borders ≈ 1.3–1.4:1 on the cream background (`--input`, `--border`) → at least 3:1 (WCAG 1.4.11). Dark: `text-destructive` on `bg-destructive/10` ≈ 4.0:1 (login, meal-fields, tags) and the destructive Button variant → at least 4.5:1. Fix via theme variables and shadcn variant classes, no per-component colour literals. Keep the playful palette.

**5. Theme switch (L3).** `mode-watcher` is mounted and `src/app.html` reads `mode-watcher-mode`, but nothing calls `setMode`. Expected: a theme choice "Hell / Dunkel / System" in the "Mehr" menu (`app/more-menu.svelte`) with lucide `Sun`/`Moon`/`Monitor`, persisted by mode-watcher, 44px items, German labels from `de.ts`.

Mobile-first at 375px; tap targets at least 44px. German UI with informal "du"; no emojis; icons are lucide only.

## Open questions
