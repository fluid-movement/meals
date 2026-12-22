---
type: decision
title: Restore re-inserts from values the client posts back
description: '`restorePlannedItem` reuses the old id and splices it in at the old `sort_order`, so a second "Rückgängig" adds nothing; the meal may be archived by then.'
date: "2026-12-22"
issue: 01MACFTT1TP04MNENQJD03RW25
scope:
  - src/lib/server/plan.ts
  - src/lib/server/requests.ts
---

`restoreRequest` keeps `requested_at`, requester and note, drops a foreign requester, refuses archived meals and keeps a newer wish for the same meal (`exists`).
