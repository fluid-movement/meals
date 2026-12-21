---
type: decision
title: Timestamp and S3 key format
description: 'Local file: `DATA_DIR/backups/app-YYYYMMDDTHHMMSSZ.db.gz` (UTC, sortable).'
date: "2026-12-21"
issue: 01MABZ27XSV771XEYMZAGRXFBW
scope:
  - src/cli/backup.ts
---

S3 key: the fixed prefix `backups/` plus the same name. I chose a fixed prefix so that the least-privilege policy and the lifecycle rule have one prefix to target, without adding an extra env variable.
