---
type: decision
title: Timezone resolution lives in src/lib/server/timezone.ts
description: Valid tz cookie → else valid `APP_TIMEZONE` → else UTC.
date: "2026-12-21"
issue: 01MABZWYW3V3STX5AE26DM95KB
scope:
  - src/hooks.server.ts
  - src/lib/server/timezone.ts
---

Validation is `isValidTimeZone` in `date.ts` (checks `Intl.supportedValuesOf('timeZone')`, plus explicit `UTC`, which is not in that list). `handleToday` is a separate `Handle` composed with `sequence(handleToday, handleBetterAuth)`; the auth issue can append its handles. `App.Locals.today` is a required string.
