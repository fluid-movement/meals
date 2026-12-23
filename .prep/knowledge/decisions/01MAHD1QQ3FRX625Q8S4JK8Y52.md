---
type: decision
title: Tests that used the removed fields as samples use others
description: The import merge tests use `book_page` instead of `servings`.
date: "2026-12-23"
issue: 01MAHCQKFX0B31SRVTYZZ8KSTF
scope:
  - src/lib/server/import.spec.ts
  - src/lib/server/search.spec.ts
  - e2e/foundation.e2e.ts
  - e2e/search.e2e.ts
---

The test for focusing the first wrong field uses a wrong recipe link instead of a wrong picture link. The test for an address that is not written canonically uses `effort=02` instead of `maxMinutes=030`.
