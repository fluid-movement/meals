---
type: decision
title: Backups are infra-level (Coolify scheduled database backups), not in the app
description: The app has no backup, S3 or restore code; Coolify's scheduled Postgres backups to S3 cover the data (see docs/deploy.md). The JSON import/export feature stays as a data feature. The pre-migration snapshot, ALLOW_EMPTY_DB and /data volume protection were removed with SQLite.
date: "2026-12-21"
scope:
  - '**'
supersedes:
  - 01MACE2D9A7FGACECAP871CTJS
---


