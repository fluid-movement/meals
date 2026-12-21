---
type: decision
title: Request list excludes archived meals and shows the planned hint
description: '`listRequests` joins only non-archived meals.'
date: "2026-12-21"
issue: 01MABZ25MF1DC6QMTB990VB9XR
scope:
  - src/lib/server/requests.ts
---

`planned_date` is the earliest `planned_item.date >= today` for the meal, with `today` passed in. The page formats it with `formatDayShort`, so it shows "geplant am Mo., 21.12.".
