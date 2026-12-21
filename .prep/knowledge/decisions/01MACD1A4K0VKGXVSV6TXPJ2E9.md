---
type: decision
title: Restore writes a temp file next to app.db and renames it into place
description: The temp file sits in the same directory, so the rename is atomic.
date: "2026-12-21"
issue: 01MABZ27XSV771XEYMZAGRXFBW
scope:
  - src/cli/restore.ts
---

integrity_check runs before anything is deleted. `app.db-wal`, `-shm` and `-journal` are removed before the rename. If decompression or the check fails, the current app.db stays as it was (tested). Gzip is detected by magic bytes, so a plain `.db` also works. The command does not keep a copy of the replaced app.db (not requested); the runbook says to copy it out first if it may still be needed.
