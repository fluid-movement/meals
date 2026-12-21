---
title: App shell, German strings and playful theme
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MABZ1BW46E9GB9KXTYFV8GNX
priority: high
---

Make the app look and sound like the project: set html lang=de, create the German UI string module (src/lib/i18n/de.ts) with a tiny helper, and a colorful, slightly silly theme following AGENTS.md and the 'UI is German and playful' decision. Replace the neutral palette in src/routes/layout.css with a playful one (vibrant primary/secondary/accent, tinted backgrounds, matching chart colors, dark mode that stays colorful), rounder radius, a fun display font alongside the body font, and friendly micro-interactions (respecting prefers-reduced-motion).

App shell in src/routes/+layout.svelte: bottom tab bar on phones with five entries (Plan, Gerichte, Suche, Wünsche, Mehr) that becomes a side or top nav on desktop. The Mehr menu holds Statistik, Überrasch uns, Tags, Daten (import/export) and Abmelden (a form posting to /logout, implemented by the auth issue). Routes behind entries that do not exist yet may 404 until their issue lands. Safe-area padding, a page header component, an empty-state component with a food emoji and a cheeky German line, and a Toast setup.

Landing page: the home route is a simple German placeholder for now (it will probably become the meal plan later; do not decide or redirect yet).

Also provide the shared date module and the client-owned 'today': the client writes a tz cookie from Intl.DateTimeFormat().resolvedOptions().timeZone, the server derives event.locals.today (YYYY-MM-DD) from it, falling back to env APP_TIMEZONE (default UTC) on the very first request.

## Open questions
