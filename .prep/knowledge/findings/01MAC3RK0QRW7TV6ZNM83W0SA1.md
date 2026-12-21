---
type: finding
title: Better Auth's memory rate-limit store is module-global
description: '`node_modules/better-auth/dist/api/rate-limiter/index.mjs` keeps one `Map` for all auth instances in the process.'
date: "2026-12-21"
issue: 01MABZ23TXRT6AT5VKRKQ3HMBK
---

Tests that sign in must use a distinct `x-real-ip` per test, which `auth.spec.ts` does with `nextIp()`. Otherwise limits leak between tests.
