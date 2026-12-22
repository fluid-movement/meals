---
type: decision
title: Action errors are worded by status
description: 404 gives `de.meals.notFound`, an `error` result without a status is a network failure, with a status a server error.
date: "2026-12-22"
issue: 01MACFTT1TP04MNENQJD03RW25
scope:
  - src/lib/action-errors.ts
---

`error` results no longer call `update()`, which would have replaced the page with the error page. Used by the request button and the meal detail page only.
