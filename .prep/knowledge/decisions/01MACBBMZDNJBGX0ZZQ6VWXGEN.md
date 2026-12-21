---
type: decision
title: The service worker lives in `src/service-worker/` with its own tsconfig
description: Kit 3 generates `$app/tsconfig/service-worker` (WebWorker lib) and expects the root tsconfig to exclude `src/service-worker`.
date: "2026-12-21"
issue: 01MABZ27HHYECMEGK0TERYTG4H
scope:
  - src/service-worker/**
  - tsconfig.json
  - package.json
---

That keeps WebWorker types out of the DOM program. Kit resolves `src/service-worker/index.ts` as the entry. `pnpm check` now ends with `tsc -p src/service-worker`, so the worker is type-checked too.
