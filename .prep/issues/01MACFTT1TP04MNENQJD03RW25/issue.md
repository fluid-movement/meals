---
title: Rework row actions in search and meal lists
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACF3WDS2QAQSMDATJ6AGNB7
tags:
  - ui
---

**H4 (measured).** `src/routes/search/+page.svelte:229-249`: each result row is `MealListItem` + like (48px) + request (48px+) + assign (48px) + gaps, leaving about 110px for the name at 375px ("Linsensu…", "Omas La…"). The request and assign buttons are top-aligned while the heart is centered (`RequestButton`'s form is `items-center` but the button is not stretched).

**M7 (measured).** Like/request buttons float outside the rounded meal card at `src/routes/meals/+page.svelte:82-92` and `search/+page.svelte:229-249`, so actions look disconnected from their meal. `src/routes/tags/+page.svelte:100-147`: action buttons sit in a `flex flex-wrap` parent and drop to a second line for longer names ("Nudeln" at 375px), giving uneven row heights, while the categories list uses `flex-nowrap`.

Expected:
- A row keeps at most one or two visible actions (like plus one primary); secondary actions (request, plan/assign) move into a per-row overflow menu using the installed shadcn `DropdownMenu` (trigger is a 44px icon button with a German `aria-label`, lucide `EllipsisVertical` icon), or into a second row inside the card.
- Actions are part of the card surface (inside the same container) and vertically centered with each other.
- The meal name gets at least 60% of the row width at 375px; name container has `min-w-0` and wraps unbroken names (`[overflow-wrap:anywhere]`) instead of overflowing.
- Tags rows: actions stay on the same line (`flex-nowrap`, name `min-w-0` wraps), matching the categories list.
- German labels from `de.ts`, informal "du"; no emojis (lucide icons only); tap targets at least 44px.

## Open questions
