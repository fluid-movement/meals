---
title: 'Navigation polish: active "Mehr" state, start page, titles, back links'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
tags:
  - ui
---

**M6.**
- `src/routes/+layout.svelte:86-92,133`: the `MoreMenu` trigger never gets `aria-current` or active styling, so on `/stats`, `/surprise`, `/tags`, `/settings/data` no nav item is highlighted (measured). Expected: compute `moreNav.some(isActive)` and style the trigger like an active nav item (bottom nav and sidebar), with `aria-current="page"` semantics on the active menu entry.
- Login redirects to `/` (measured), a placeholder page, while the manifest `start_url` is `/plan` (`static/manifest.webmanifest:9`). `/` shows an `EmptyState` whose title duplicates the page title ("Hallo, Hunger!" twice, `src/routes/+page.svelte:8,10`) and outdated copy `de.home.intro` ("Hier landet bald euer Wochenplan"). Expected: `/` redirects to `/plan` (server-side), login lands on `/plan` (unless a `redirectTo` is given); remove the obsolete home strings.
- `/` and `/stats` have no own `<title>` (`src/routes/+page.svelte`, `src/routes/stats/+page.svelte`). Expected: German `svelte:head` title on `/stats` (and any other page missing one).

**L4.** Bottom-nav label "Mehr" sits ~4px lower than the other labels at 375px (`+layout.svelte:48,133`, `<button>` vs `<a>` line-height). Expected: aligned baselines.

**L6.**
- `src/routes/meals/new/+page.svelte` and `src/routes/meals/[id]/edit/+page.svelte` have no back link in the header (detail has one at `src/routes/meals/[id]/+page.svelte:62-70`); new has no cancel button (`meals/new/+page.svelte:111-113`). Expected: back link in the header and an "Abbrechen" button (ghost/outline) next to save.
- `src/routes/plan/[date]` shows the date in header, subtitle and day card; hide the day-card date header on the day page (`showDayLink=false`).

German, informal "du"; mobile-first at 375px with 44px targets; shadcn `Button` with `href`; no emojis (back arrow is a lucide `ArrowLeft`).

## Open questions
