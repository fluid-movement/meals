---
type: decision
title: Nav routes are plain hrefs with an eslint disable
description: Nav targets (/plan, /meals, /search, /wishes, /stats, /surprise, /tags, /data) mostly do not exist yet, so typed `resolve()` would fail `pnpm check`.
date: "2026-12-21"
issue: 01MABZWYW3V3STX5AE26DM95KB
scope:
  - src/routes/+layout.svelte
  - src/lib/components/app/*
---

The files carry `eslint-disable svelte/no-navigation-without-resolve` with a reason. `eslint.config.js` turns that rule off for `src/lib/components/ui/**` (generated shadcn button renders hrefs). Later issues can switch to `resolve()` once routes exist.
