---
type: decision
title: Backups are infra-level (Coolify volume backup), not in the app
description: 'User decision: the app has no backup, S3 upload or restore code. A persistent Coolify volume at /data is backed up by Coolify; restore means stop app, replace app.db (remove -wal/-shm), start. Kept: the automatic pre-migration VACUUM INTO snapshot, ALLOW_EMPTY_DB protection, and the JSON import/export feature (a data feature, not infra backup). Reason: infra-level backups are simpler and more robust than app-level S3 code.'
date: "2026-12-21"
issue: 01MACE23P0PB6JTDXY46N45PZF
---


