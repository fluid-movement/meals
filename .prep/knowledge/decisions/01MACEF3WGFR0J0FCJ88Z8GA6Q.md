---
type: decision
title: Ctrl-C exits with code 130 and no error message
description: In raw mode Ctrl-C arrives as a byte, not as SIGINT.
date: "2026-12-21"
issue: 01MACE4FPPCYZ8TZM77E2AJESB
scope:
  - src/cli/index.ts
---

The reader rejects with `InterruptedError`, and `main`'s error handler maps that to `process.exit(130)`, the conventional SIGINT exit code, without printing `Error:`.
