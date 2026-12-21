---
type: decision
title: Service worker freshness contract and the golden-path gate (*.e2e.ts naming)
description: 'Online, data and pages are always fresh: __data.json is network-first with no timeout and falls back to the cache only on a network error; allowlisted HTML navigations are network-first with a ~3 s timeout, cache fallback, and the late response is stored and triggers invalidateAll; partial (skip) data responses are never stored under the stripped key; logout clears the data caches and a generation counter stops late writes after a clear; a German banner shows whenever content comes from the cache. e2e/golden-path.e2e.ts (SW active, production build) is the standing gate every issue keeps green; all Playwright files are named *.e2e.ts because testMatch is **/*.e2e.{ts,js}, and checkers confirm the test:e2e output lists them. Committed e2e stays small (about 10 tests by the end of the current queue).'
date: "2026-12-21"
scope:
  - '**'
supersedes:
  - 01MACGYM5V2CGEHS3ZD0W0MX75
---


