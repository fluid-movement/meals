---
type: decision
title: Which Postgres cause messages are logged
description: An allow-list of SQLSTATE classes (08, 28, 3D, 40, 42, 53, 57, 58); all others, including 22 and 23, log no message.
date: "2026-12-22"
issue: 01MAEK3D2GYKK1AS1NS108BYFP
scope:
  - src/lib/server/redact.ts
---

Errors without a Postgres `severity` (network, client timeouts) keep their message. If a message cannot be located in its stack, the whole stack is dropped.
