---
title: Balance card radius and padding, fix planner card layout
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
tags:
  - ui
---

Cards look squished: a very large corner radius combined with small padding pushes text and badges into the curve. Fix the radius/padding balance app-wide and make the desktop week grid usable.

**H1, radius vs padding (measured).** `--radius` is 1.25rem (`src/routes/layout.css:33`), `--radius-3xl` = radius*2.2 (`layout.css:117`) = 44px, used with `p-3` (12px).
- Planner day card `src/lib/components/plan/day-card.svelte:53` (`rounded-3xl … p-3`): text and the "Heute" badge sit inside the arc; the badge collides with the corner on desktop. Inner item rows `rounded-2xl` (36px) on `px-3 py-2` (`day-card.svelte:94,97`) turn one-line items into pills and multi-line names hug the curve.
- Same pattern: `plan/plan-board.svelte:95`, `meals/meal-list-item.svelte:24`, `rediscover-strip.svelte:38`, `routes/requests/+page.svelte:41`, `routes/tags/+page.svelte:99,158`, `routes/stats/+page.svelte:42,65,97,119,149,177`, `routes/settings/data/+page.svelte:111,129`, `meals/meal-fields.svelte:183`, `meals/tag-picker.svelte:98`, `app/empty-state.svelte:14`, `routes/meals/new/+page.svelte:70`; `Card.Root` overridden to `rounded-3xl` at `routes/meals/[id]/+page.svelte:138,172,208`, `routes/login/+page.svelte:21` on top of Card's own `rounded-2xl` (`ui/card/card.svelte:19`). `surprise/+page.svelte:125` (p-6) is fine.
- Expected: one card radius token for dense cards (about `rounded-xl` = 28px or smaller) with padding of at least radius/2.5 (`p-4`/`p-5`); keep `rounded-3xl` only for hero/empty states. Prefer `Card.Root` (shadcn-svelte, see `.agents/skills/shadcn-svelte`) or one shared surface component over ~15 hand-rolled copies; adjust radius via the theme CSS variables in `layout.css`, not per-file overrides. Inner item rows use a smaller radius than their card. `plan-board.svelte:95-101` (L6): the empty-day rediscover strip must not nest a second rounded card inside the day card.

**H2, desktop seven-column grid (measured).** `plan-board.svelte:77` switches to `lg:grid-cols-7` at 1024px despite the 240px sidebar and `md:px-8` (`+layout.svelte:66,99-100`). Slot headings (`day-card.svelte:78`, `truncate`) are cut off at 1024/1280/1440px; item names wrap letter by letter (~90px text width at 1280) because the reorder column (`day-card.svelte:116-132`, 32px buttons) eats width.
- Expected: seven columns only when each column is at least ~11rem wide (`2xl:` or an auto-fit `minmax(11rem,1fr)` grid, horizontal scroll acceptable); below that, fewer columns. Reorder controls leave the narrow card (move them into the item sheet `plan/item-sheet.svelte`, or show them only on hover/focus). Slot headings wrap instead of truncating. Item names keep `break-words`.

Mobile-first at 375px; tap targets stay at least 44px. German UI with informal "du"; no emojis; icons are lucide only.

## Open questions
