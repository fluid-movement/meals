---
type: decision
title: Timestamp formatter and zone via root layout data
description: '`formatTimestamp(at, timeZone)` caches one `Intl.DateTimeFormat` per zone.'
date: "2026-12-21"
issue: 01MACG9DCNRTREJD2JHVMMDQVF
scope:
  - src/lib/i18n/format.ts
  - src/routes/+layout.server.ts
  - src/routes/requests/+page.svelte
---

A new `src/routes/+layout.server.ts` returns `appTimeZone = resolveTimeZone(undefined, APP_TIMEZONE)`. That is the validated APP_TIMEZONE, UTC if unset, with no hard-coded zone.
