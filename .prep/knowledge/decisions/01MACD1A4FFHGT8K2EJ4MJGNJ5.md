---
type: decision
title: Backup copies with VACUUM INTO and checks integrity before upload
description: This is the same mechanism the existing pre-migrate snapshot uses.
date: "2026-12-21"
issue: 01MABZ27XSV771XEYMZAGRXFBW
scope:
  - src/cli/backup.ts
---

It gives a consistent copy, without free pages, while the app is writing, and includes rows that are still in the WAL (the test leaves rows in the WAL). The raw `.db` is deleted after gzipping, so only `app-<stamp>.db.gz` stays locally. If the upload fails, the local gz is kept.
