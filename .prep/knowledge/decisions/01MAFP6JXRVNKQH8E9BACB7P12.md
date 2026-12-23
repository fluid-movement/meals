---
type: decision
title: '`timesEaten` is deleted, `lastEaten` stays'
description: The meal page was the only user of `timesEaten`; afterwards only specs would have called it.
date: "2026-12-22"
issue: 01MAFKTY18Q47CNP9JZKN04PRR
scope:
  - src/lib/server/history.ts
---

`lastEaten` is still used by the suggestions. The recorded decision "History helpers return Maps" names both and now applies to `lastEaten` only.
