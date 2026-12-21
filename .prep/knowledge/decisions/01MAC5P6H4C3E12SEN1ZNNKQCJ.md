---
type: decision
title: Route is /requests, nav href changed from /wishes
description: The brief names `src/routes/requests`, but the scaffold nav pointed at `/wishes`.
date: "2026-12-21"
issue: 01MABZ25MF1DC6QMTB990VB9XR
scope:
  - src/lib/components/app/nav-items.ts
  - src/routes/requests/**
---

I changed the nav href to `/requests`. The label stays "Wünsche".
