---
type: decision
title: Data functions return booleans or result codes instead of throwing
description: This matches `meals.ts`.
date: "2026-12-21"
issue: 01MABZ24RMC5VX40HXJB0CD22Y
scope:
  - src/lib/server/tags.ts
---

A foreign household id returns `false` or `undefined` and changes nothing. `renameTag` and `renameCategory` return `'ok' | 'not_found' | 'conflict' | 'blank'`. Routes map these to German errors.
