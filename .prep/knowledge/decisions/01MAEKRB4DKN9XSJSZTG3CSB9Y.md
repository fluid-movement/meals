---
type: decision
title: A new picked tag whose category is gone is created without a category
description: Before, `createTag` returned undefined and the tag was silently dropped, which is the loss item 3 is about.
date: "2026-12-22"
issue: 01MAEK3D2GYKK1AS1NS108BYFP
scope:
  - src/lib/server/tags.ts
---


