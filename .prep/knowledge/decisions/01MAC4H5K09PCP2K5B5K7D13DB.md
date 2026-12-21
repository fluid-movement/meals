---
type: decision
title: Command logic lives in src/cli/commands.ts, DB opening in src/cli/open-db.ts
description: The brief only names index.ts and households.ts.
date: "2026-12-21"
issue: 01MABZ246D0NJ3M1V8D0S6S24R
scope:
  - src/cli/**
---

index.ts runs `main()` on import, so tests could not import from it. The command functions take `{db, auth}` so tests call them directly.
