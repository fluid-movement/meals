---
type: finding
title: Import and meal save collided without a shared lock
description: The save held the meal row and inserted a tag, while an overwrite import had inserted that tag and then needed the meal (40P01); the plain inserts also raised 23505 on tag and category names.
date: "2026-12-22"
issue: 01MAEK3D2GYKK1AS1NS108BYFP
---

The new test in `import.spec.ts` covers this: with the `lockTags` line removed from `runImport`, three runs out of three failed (one with 23505, two with 40P01).

This closes the earlier open item "Import does not take the tag lock".
