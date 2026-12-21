---
type: decision
title: 'Deploy docs: added a "Backups" section and reworded the verification list'
description: '`docs/deploy.md` gained a short Backups section (Coolify volume backup for `/data`, plus the stop / replace `app.db` / delete `-wal` and `-shm` / start restore steps).'
date: "2026-12-21"
issue: 01MACE23P0PB6JTDXY46N45PZF
---

The old backup-task verification items were replaced by one item: restore a real volume backup.
