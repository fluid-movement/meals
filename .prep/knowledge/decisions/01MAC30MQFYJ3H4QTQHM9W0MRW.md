---
type: decision
title: All env vars are optional in `src/env.ts`; production validation lives in the `init` hook
description: SvelteKit 3 fails a variable that has no validator and no value.
date: "2026-12-21"
issue: 01MABZ1BW46E9GB9KXTYFV8GNX
scope:
  - src/env.ts
  - src/hooks.server.ts
  - src/lib/server/env-check.ts
---

Making every variable optional is what lets `vite build` and `docker build` run with no env. `init` returns early when `building`. In non-dev mode it calls `assertProductionEnv`, which throws one error listing every problem. It then calls `getDb()`, so migrations and the mount check run at startup.
