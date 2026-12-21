---
type: decision
title: Local pruning goes by the timestamp in the file name, not by mtime
description: This keeps pruning deterministic when `now` is injected, so the test can cover it.
date: "2026-12-21"
issue: 01MABZ27XSV771XEYMZAGRXFBW
scope:
  - src/cli/backup.ts
---

Only files matching `app-<stamp>.db(.gz)` are touched. The `pre-migrate-*.db` snapshots in the same folder are left to the startup code.
