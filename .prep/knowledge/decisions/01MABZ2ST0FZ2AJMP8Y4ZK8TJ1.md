---
type: decision
title: 'Domain model: eaten history is derived from the plan; likes are one heart per meal'
description: 'No separate event table and no cooked check-off. A planned_item (date, slot, meal_id or free-text label for eating out, sort_order, note, cook_user_id) in the past counts as eaten; to correct history, edit or delete the planned item. Likes are a single shared heart: meal.liked boolean, no per-person or per-occasion reactions. Stats, suggestions, staleness, streaks are computed on read from planned items, never stored. Dates are plain local YYYY-MM-DD; audit timestamps UTC. Meals are soft-deleted (archived_at). Day-one meal fields: effort, prep/cook minutes, servings, notes, urls, book+page, image, archived_at. Slots fixed enum breakfast/lunch/dinner/snack; many meals per slot allowed. Full export carries liked and the plan instead of reactions.'
date: "2026-12-21"
scope:
  - '**'
supersedes:
  - 01MABZ01NY0WKW71GC3HKHGMYK
---


