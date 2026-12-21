---
type: decision
title: Dockerfile HEALTHCHECK runs on node
description: '`node:24-bookworm-slim` has neither curl nor wget, and Coolify''s generated healthcheck depends on one of them.'
date: "2026-12-21"
issue: 01MABZ27XSV771XEYMZAGRXFBW
scope:
  - Dockerfile
---

The HEALTHCHECK calls `fetch` on `127.0.0.1:$PORT/healthz`. I verified locally that the container becomes `healthy`.
