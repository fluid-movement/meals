---
type: decision
title: Only the action's own 404 means the meal is gone
description: A 404 that is not an action result (for example from a proxy without a backend) gives the server-error text.
date: "2026-12-22"
issue: 01MAERJX26TA7GYZNZZ6MK2HYB
scope:
  - src/lib/action-errors.ts
  - src/lib/undo-toast.ts
---


