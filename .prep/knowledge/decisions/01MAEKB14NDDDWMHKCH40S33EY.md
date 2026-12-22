---
type: decision
title: Device time zone lookup moved into `format.ts`
description: The root layout called `Intl.DateTimeFormat().resolvedOptions()`, which criterion 1's grep would hit.
date: "2026-12-22"
issue: 01MACFTVFNSF79V5M6J90Z48G9
scope:
  - src/lib/i18n/format.ts
  - src/routes/+layout.svelte
---

It now uses `deviceTimeZone()`. `client-today.svelte.ts` and `date.ts` are outside the grep's scope and unchanged.
