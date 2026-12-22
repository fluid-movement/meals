---
type: decision
title: Pool timeouts
description: '`statement_timeout` 30 s and `query_timeout` 35 s are set in `createDb`, so they apply to the CLI and tests as well as the app.'
date: "2026-12-22"
issue: 01MAEK3D2GYKK1AS1NS108BYFP
scope:
  - src/lib/server/db/index.ts
---


