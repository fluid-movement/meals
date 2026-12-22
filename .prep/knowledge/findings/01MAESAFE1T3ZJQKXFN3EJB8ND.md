---
type: finding
title: After archive or restore with an expired session the address keeps the action
description: The guard puts path and query of the POST into `redirectTo`, so after signing in the address is `/meals/<id>?/archive` (or `?/restore`).
date: "2026-12-22"
issue: 01MAERJX26TA7GYZNZZ6MK2HYB
---

The meal page renders normally and nothing is executed; it is only cosmetic. Seen in the browser; the cause is `loginUrl` in `src/lib/server/return-to.ts`, outside the footprint and unchanged.
