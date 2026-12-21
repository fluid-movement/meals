---
type: decision
title: A failing ping counts as a failure
description: The requirement says to exit non-zero on any failure.
date: "2026-12-21"
issue: 01MABZ27XSV771XEYMZAGRXFBW
scope:
  - src/cli/backup.ts
---

The ping runs only after a successful upload and pruning, has a 10 s timeout, and any non-2xx answer fails the task. That fires Coolify's failure notification even though the upload itself worked.
