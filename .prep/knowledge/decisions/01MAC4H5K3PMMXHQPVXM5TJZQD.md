---
type: decision
title: Bundle test builds into project dist/
description: The test runs esbuild into `<cwd>/dist/cli.js`, not a temp dir, because the external imports resolve from the project's node_modules.
date: "2026-12-21"
issue: 01MABZ246D0NJ3M1V8D0S6S24R
scope:
  - src/cli/cli.spec.ts
---

It then runs `node dist/cli.js user list` against a migrated temp DB and asserts empty stderr, exit 0 and the email in stdout.
