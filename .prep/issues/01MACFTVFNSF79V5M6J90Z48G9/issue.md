---
title: 'German text tidy-up: formatters, address form, unused strings, file picker'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACFTSNEBEE8EZRYQ2P7GWPD
tags:
  - ui
---

**L1.**
- Ad-hoc formatters outside `src/lib/i18n/format.ts`: `src/routes/meals/[id]/+page.svelte:24-31` (own weekday+year date formatter), `src/routes/requests/+page.svelte:17` (`Intl.DateTimeFormat('de-DE',{dateStyle:'medium'})` without `timeZone`: SSR uses the server zone, the client the device zone, so `requested_at` can show a different day after hydration), `src/routes/stats/+page.svelte:132` (literal `' %'`), and repeated `'🔥'.repeat(n)` effort displays. Expected: move all of them into `format.ts` with an explicit app time zone (same one the rest of the app uses), percent via `Intl.NumberFormat('de-DE',{style:'percent'})`, effort shown without emoji (e.g. lucide `Flame` icons repeated, or text) so it matches the emoji-removal issue.
- Address form: UI mixes plural "ihr/euch/euer" (12 occurrences, e.g. `de.meals.subtitle`, `de.search.subtitle`, `de.requests.subtitle`, `de.home.intro`) with singular "du". AGENTS.md requires informal "du". Expected: rewrite all `de.ts` strings to "du/dein". `de.meals.effort[1] = 'Easy peasy'` is English; replace with German (e.g. "Kinderleicht").
- Unused strings (verify by grep before deleting): `de.common.loading`, `de.common.retry` (used by the error-page issue), `de.common.add`, `de.suggest.stripHint`, `de.search.noTags`, `de.search.effortUpTo`, `de.plan.subtitle`, `de.requests.on`. Remove those still unused.

**M2/L1 file input.** `src/routes/settings/data/+page.svelte:135-142` uses a native file input that shows the browser's "Choose File / No file chosen" in English browsers. Expected: visually hidden native input with a German `Button` ("Datei auswählen", lucide `Upload` icon, 44px) and the selected filename or "Keine Datei ausgewählt" next to it; keyboard and label still work.

German UI, mobile-first at 375px; no emojis.

## Open questions
