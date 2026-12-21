---
type: decision
title: backup and restore are dispatched before the BETTER_AUTH_SECRET check
description: Neither command needs auth.
date: "2026-12-21"
issue: 01MABZ27XSV771XEYMZAGRXFBW
scope:
  - src/cli/index.ts
---

This lets restore run in a one-off `docker run --rm` with only the image's `DATA_DIR`.
