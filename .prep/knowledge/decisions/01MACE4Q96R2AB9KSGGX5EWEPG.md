---
type: decision
title: Kept the JSON "backup" export/import kind
description: 'The in-app full JSON export (`kind: ''backup''`, "Komplettes Backup") is a data feature that the brief says to keep, so I left it alone.'
date: "2026-12-21"
issue: 01MACE23P0PB6JTDXY46N45PZF
scope:
  - src/lib/server/export.ts
  - src/lib/server/import.ts
  - src/lib/import-export/**
  - src/routes/settings/data/**
---

A grep for "backup" still matches it, along with the `pre-migrate` snapshot code in `migrate.ts`, which also stays.
