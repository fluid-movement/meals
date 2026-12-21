---
type: decision
title: Bundle path and wrapper
description: The bundle is at `/app/dist/cli.js`, so externals resolve from `/app/node_modules`.
date: "2026-12-21"
issue: 01MABZ246D0NJ3M1V8D0S6S24R
scope:
  - Dockerfile
---

The wrapper `/usr/local/bin/cli` runs `exec node /app/dist/cli.js "$@"`. `dist` is added to .gitignore.
