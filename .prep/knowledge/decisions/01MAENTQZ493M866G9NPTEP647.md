---
type: decision
title: A data reply is parsed once per response
description: The parsed body is kept in a WeakMap keyed by the response.
date: "2026-12-22"
issue: 01MAEK3D51Y4V0WK4FBMNTC7WH
scope:
  - src/lib/sw/rules.ts
---

Clearing, storing and failure rules share one parse, and the rules still work after the body was used.
