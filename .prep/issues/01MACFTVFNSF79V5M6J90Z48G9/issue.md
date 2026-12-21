---
title: 'Final polish: German text tidy-up, file picker, iOS install'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACFJ63VBZSEYC7GYBDP0K1Z
  - 01MACF6J8EADEYJ3HZ7A5257SG
  - 01MACG9D04V2JTPGGG3CYZBDMA
  - 01MACG9DCNRTREJD2JHVMMDQVF
  - 01MACF3WDS2QAQSMDATJ6AGNB7
  - 01MACFTT7Z79H87BZB5NSTRG7C
  - 01MAD1CY7J0SC1CDC9X4DB8N0W
  - 01MACFTTVEK8NREWNKBWVCKG20
  - 01MACFTT1TP04MNENQJD03RW25
tags:
  - ui
---

Final polish, runs LAST: German text tidy-up across `de.ts` (only final once every other issue has edited it), the remaining ad-hoc formatters, a German file picker, and PWA install polish for iOS.

**1. Formatters (L1).** Ad-hoc formatters outside `src/lib/i18n/format.ts`: `routes/meals/[id]/+page.svelte` (own weekday+year date formatter), `routes/stats/+page.svelte` (literal `' %'`), and any other `Intl.*`/`toLocale*` call in routes and components. Expected: move them into `format.ts`; timestamps use the time-zone-aware helper added by 01MACG9DCNRTREJD2JHVMMDQVF (APP_TIMEZONE via layout data), date-only YYYY-MM-DD values keep the existing UTC-based date formatters; percent via `Intl.NumberFormat('de-DE', { style: 'percent' })`. (The requests date and the effort display are already done by 01MACG9DCNRTREJD2JHVMMDQVF and 01MACF6J8EADEYJ3HZ7A5257SG.)

**2. Address form (user decision: singular informal "du" everywhere).** `de.ts` mixes plural "ihr/euch/euer/eure" (about 12 strings, e.g. `de.meals.subtitle`, `de.search.subtitle`, `de.requests.subtitle`) with "du". Rewrite every string to "du/dein/deine" (each person uses their own phone). `de.meals.effort[1] = 'Easy peasy'` is English; replace it with German (e.g. "Kinderleicht").

**3. Unused strings.** After all other issues: find `de.ts` keys with no reference in `src` (candidates from the audit: `de.common.loading`, `de.common.add`, `de.suggest.stripHint`, `de.search.noTags`, `de.search.effortUpTo`, `de.plan.subtitle`, `de.requests.on`; `de.common.retry` is used by the error page) and remove them; verify each by grep before deleting.

**4. German file picker (M2/L1).** `routes/settings/data/+page.svelte` uses a native file input that shows "Choose File / No file chosen" in English browsers. Expected: visually hidden native input with a German `Button` ("Datei auswählen", lucide `Upload` icon, touch size) and the selected filename or "Keine Datei ausgewählt" next to it; keyboard and label still work; the import (including the overwrite confirm from 01MACFTT1TP04MNENQJD03RW25) still works.

**5. iOS install (L4).** `src/app.html` has no `apple-touch-icon` link and no `apple-mobile-web-app-*` meta, so an iPhone home-screen install uses a page screenshot. Expected: a 180x180 `static/apple-touch-icon.png` with a non-transparent background in the theme colour, made from `static/icons/icon-512.png` (e.g. `sips -z 180 180` plus padding onto a theme-colour background with sips/ImageMagick; commit only the resulting PNG, no generator script needed), `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style` (matching the theme, works with `viewport-fit=cover`) and `apple-mobile-web-app-title` (German short name, same as the manifest `short_name`). Add the icon to the service worker precache list if static assets are listed explicitly.

**6. Toast safe area (L3).** The sonner Toaster at `top-center` (`+layout.svelte` / `ui/sonner/sonner.svelte`) has no offset tied to `env(safe-area-inset-top)`. Expected: the Toaster's `offset`/`mobileOffset` (or a CSS variable in `layout.css`) uses `max(1rem, env(safe-area-inset-top))`.

German UI, mobile-first at 375px; no emojis.

## Open questions
