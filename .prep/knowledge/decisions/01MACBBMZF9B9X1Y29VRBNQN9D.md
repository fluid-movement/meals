---
type: decision
title: The offline fallback is inline HTML from the worker
description: It is self-contained HTML (status 503, no-store) with links to the cached Plan, Gerichte and Wünsche pages, and its strings live in `de.offline`.
date: "2026-12-21"
issue: 01MABZ27HHYECMEGK0TERYTG4H
scope:
  - src/lib/sw/offline.ts
---

It works in dev and needs no extra public route or prerendering.
