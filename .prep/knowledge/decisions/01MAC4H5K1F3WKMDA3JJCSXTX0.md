---
type: decision
title: better-auth and drizzle-orm moved from devDependencies to dependencies
description: The bundle marks them external (`--packages=external`), and the runtime image installs production dependencies only.
date: "2026-12-21"
issue: 01MABZ246D0NJ3M1V8D0S6S24R
scope:
  - package.json
---

I added `esbuild` and `tsx` as devDependencies. The lockfile is updated.
