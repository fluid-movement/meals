---
title: 'Page UX 1: navigation, start page, error page, long-name headers'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACFJ63VBZSEYC7GYBDP0K1Z
  - 01MACF6J8EADEYJ3HZ7A5257SG
  - 01MACG9DCNRTREJD2JHVMMDQVF
  - 01MACF3WDS2QAQSMDATJ6AGNB7
  - 01MACFTT7Z79H87BZB5NSTRG7C
  - 01MAD1CY7J0SC1CDC9X4DB8N0W
tags:
  - ui
---

Page-level UX, part 1 (navigation and page frame): active "Mehr" state, start page, titles, back links, a styled error page, and headers that survive long names.

**1. Active "Mehr" (M6).** In `src/routes/+layout.svelte` the `MoreMenu` trigger never gets `aria-current` or active styling, so on `/stats`, `/surprise`, `/tags`, `/settings/data` no nav item is highlighted. Expected: compute `moreNav.some(isActive)` and style the trigger like an active nav item (bottom nav and sidebar), with `aria-current="page"` on the active menu entry. (L4) The bottom-nav label "Mehr" sits ~4px lower than the other labels at 375px (`<button>` vs `<a>` line-height): align the baselines.

**2. Start page.** Login redirects to `/`, a placeholder page with a duplicated title ("Hallo, Hunger!" twice) and outdated copy `de.home.intro`, while the manifest `start_url` is `/plan`. Expected: `/` redirects to `/plan` server-side (new `src/routes/+page.server.ts`); login lands on `/plan` unless a `redirectTo` is given; remove the obsolete `de.home.*` strings.

**3. Titles.** `/` and `/stats` have no own `<title>`. Expected: German `svelte:head` title on `/stats` and on any other page missing one.

**4. Back links and cancel (L6).** `meals/new` and `meals/[id]/edit` have no back link in the header (the detail page has one), and new has no cancel button. Expected: a back link in the header (lucide `ArrowLeft`) and an "Abbrechen" button (ghost/outline) next to save. Targets are plain hrefs, not `history.back()`: new → `/meals`, edit → `/meals/[id]`. `plan/[date]` shows the date three times: hide the day-card date header on the day page (`showDayLink=false`).

**5. Styled error page (H5).** There is no `src/routes/+error.svelte`; `/definitely-missing`, `/plan/not-a-date` and `/meals/<bad-id>` render "404 / Diese Seite ist wohl schon aufgegessen." as unstyled text (`src/hooks.server.ts` supplies only the message). Expected: `+error.svelte` inside the app shell using `EmptyState` (lucide icon prop from 01MACF6J8EADEYJ3HZ7A5257SG, card surface from 01MACF3WDS2QAQSMDATJ6AGNB7): status-specific lucide icon, German title and message from `de.ts`, a large primary "Zum Plan" button linking to `/plan` (shadcn `Button` with `href`, touch size). 404 and other statuses get different wording; 5xx shows a "Nochmal versuchen" action that reloads, using the existing `de.common.retry`. German `<title>` via `svelte:head`. Works in light and dark.

**6. Long-name-safe headers (H3, measured).** `app/page-header.svelte`: the title block has no `min-w-0` and no word breaking; a meal with a long unbroken name made the detail page 1166px wide at a 375px viewport. Expected: `min-w-0` and `[overflow-wrap:anywhere]` on the header text block so titles and subtitles wrap; header actions stay visible at 44px. Apply the same rule where a meal or tag name is printed in a heading (detail cards on `meals/[id]`, `plan/[date]` title, requests list, edit page subtitle). No visual change for normal-length names.

German, informal "du"; mobile-first at 375px with 44px targets (use the touch button variants from 01MAD1CY7J0SC1CDC9X4DB8N0W); no emojis, lucide icons only; all strings in `de.ts`.

## Open questions
