---
type: decision
title: Rename to a name that equals another tag or alias is a conflict
description: The user has to merge instead.
date: "2026-12-21"
issue: 01MABZ24RMC5VX40HXJB0CD22Y
scope:
  - src/lib/server/tags.ts
---

A case-only or accent-only rename just updates the display name and adds no alias. Renaming back to one of the tag's own aliases removes that alias, because it is now the name.
