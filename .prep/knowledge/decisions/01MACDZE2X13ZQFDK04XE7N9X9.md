---
type: decision
title: Flag passed through tsx, no NODE_OPTIONS
description: '`tsx --env-file-if-exists=.env src/cli/index.ts` works on Node 24.24.'
date: "2026-12-21"
issue: 01MACDVGJNCS778ZD5TK4K5SA3
scope:
  - package.json
---

I ran it against a temp `.env` and a temp DATA_DIR, and `user list` succeeded.
