---
type: decision
title: Limits for typed text live in meal-schema.ts and are checked where data enters
description: Names of tags and categories 100, wish notes 500, planned notes 20,000 like meal notes; checked in the action, not in data functions; undo accepts what was stored.
date: "2026-12-22"
issue: 01MAFKTYJRBAZW401FW1W1WT2P
scope:
  - src/lib/meal-schema.ts
  - src/lib/server/*-actions.ts
  - src/lib/server/form.ts
---

The rules sat at single entry points: a 101-character tag could be stored, and the app's own backup was then refused; NUL in a note raised a database error; five copies of the same reader existed.

- `src/lib/meal-schema.ts` holds every limit: names of tags and categories 100, wish notes 500, notes of planned items like meal notes (20,000), the meal fields as before.
- Checked in the action, and in the schema for meals files. Data functions do not check.
- A backup has no length or count limit; the database decides (import issue).
- Undo accepts what was stored.
