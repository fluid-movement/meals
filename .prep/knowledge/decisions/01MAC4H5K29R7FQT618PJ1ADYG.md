---
type: decision
title: Password input
description: '- The interactive prompt is muted and asked twice (create and reset), and it requires a TTY.'
date: "2026-12-21"
issue: 01MABZ246D0NJ3M1V8D0S6S24R
scope:
  - src/cli/index.ts
---

- `--password-stdin` reads all of stdin and uses the first line.
- Prompts go to stderr.
- The CLI passes `ORIGIN`, or `http://localhost`, as `baseURL` to silence Better Auth's "Base URL is not set" warning.
- `BETTER_AUTH_SECRET` is required.
