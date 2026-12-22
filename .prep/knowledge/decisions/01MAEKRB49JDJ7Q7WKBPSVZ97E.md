---
type: decision
title: Meal and tags are saved in one transaction under a tag lock (changes 01MAC4TP4E98DH1F4TAGMBJB24)
description: '`saveMeal` takes `lockTags` first; rename, merge and delete of tags and categories take the same lock.'
date: "2026-12-22"
issue: 01MAEK3D2GYKK1AS1NS108BYFP
scope:
  - src/lib/server/meal-save.ts
  - src/lib/server/tags.ts
  - src/routes/meals/**
---

`setMealTags` now leaves out unknown or foreign ids instead of rejecting the whole list. It returns false only for a meal outside the household.
