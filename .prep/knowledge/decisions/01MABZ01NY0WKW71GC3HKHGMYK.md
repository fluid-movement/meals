---
type: decision
title: 'Domain model: eaten history is separate from the plan'
description: 'Planned items (date, slot, meal, status) and eaten events (meal_event, append-only) are distinct. Marking a planned meal cooked writes an event. Events may be ad-hoc or eating-out with a free-text label and no meal. Likes are per person per event (meal_reaction, unique event+user); ''both liked'' and favourites are derived. Stats, suggestions, staleness, streaks are computed on read, never stored. Dates are plain local YYYY-MM-DD; audit timestamps UTC. Meals are soft-deleted (archived_at) so history never breaks. Day-one meal fields: effort, prep/cook minutes, servings, notes, urls, book+page, image, archived_at. Slots are a fixed enum: breakfast, lunch, dinner, snack; many meals per slot allowed.'
date: "2026-12-21"
scope:
  - '**'
---


