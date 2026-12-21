---
type: decision
title: Data caches are versioned per build, and the worker activates at once
description: Cached HTML points at this build's immutable assets.
date: "2026-12-21"
issue: 01MABZ27HHYECMEGK0TERYTG4H
scope:
  - src/service-worker/index.ts
---

Activation deletes every cache except `static-<version>` and `data-<version>`, so an old page never loads deleted JS. The worker calls `skipWaiting()` and `clients.claim()`.
