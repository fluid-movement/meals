---
type: decision
title: URLs are also limited by their normalized length
description: '`url_normalized` is in a btree index (row limit about 2700 bytes), and percent-encoding can expand a URL under 2,000 characters past that.'
date: "2026-12-22"
issue: 01MAEK3D2GYKK1AS1NS108BYFP
scope:
  - src/lib/meal-schema.ts
---

A normalized form over 2,500 is refused with the same "too long" message. Only unusual URLs are affected.
