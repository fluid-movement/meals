---
type: decision
title: '`pnpm auth:schema` loads `src/lib/server/auth.cli.ts`'
description: This file exports `auth = createAuth(createDb(':memory:'))`, so the CLI needs no env and no SvelteKit virtual modules.
date: "2026-12-21"
issue: 01MABZ1BW46E9GB9KXTYFV8GNX
scope:
  - src/lib/server/auth.cli.ts
---

The app passes `sveltekitCookies(getRequestEvent)` through `opts.plugins`, which keeps it as the last plugin.
