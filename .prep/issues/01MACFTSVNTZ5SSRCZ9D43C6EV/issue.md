---
title: Make page headers safe for long unbroken names
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
tags:
  - ui
---

**H3 (measured).** `src/lib/components/app/page-header.svelte:13-15`: the title block has no `min-w-0` and no word breaking. With a meal named like `Supercalifragilistic…_Superlangeswort…` the meal detail page had `scrollWidth 1166` at a 375px viewport, so the whole page scrolls horizontally. The edit page subtitle (`src/routes/meals/[id]/edit/+page.svelte:25`) has the same risk.

Expected:
- The header text block gets `min-w-0` and `[overflow-wrap:anywhere]` (or `break-words` that also breaks unbroken strings) so titles and subtitles wrap inside the viewport; header actions stay visible and keep 44px tap targets.
- Check every other place that prints a meal or tag name in a heading (detail cards on `meals/[id]`, `plan/[date]` title, requests list) and apply the same rule where it is missing. Planner items and tags already use `break-words`; search/meal list rows are handled in the row-actions issue.
- No visual change for normal-length names. Mobile-first at 375px.

## Open questions
