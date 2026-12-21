---
title: 'Meal planner: days, fixed slots, multiple meals per slot'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MABZ24GCWWPQQN4QVS6XH7Y7
priority: high
---

Week view of days with fixed slots breakfast, lunch, dinner, snack. Only library meals can be planned (no free-text or eating-out label items); planned_item.meal_id is NOT NULL. Multiple meals per slot allowed and orderable (tap-based up/down, no drag and drop required). Per planned item: remove, move to another day/slot, duplicate to another day/slot, note, and who-cooks (optional: one of the household's users or unset; null means unspecified).

Slot picker: tapping a slot opens a picker sheet with a search box over non-archived meals and a quick-create row ("<Name> neu anlegen") that creates a meal with only the typed name (meals data module) and plans it in one step. The requests issue later adds a Wünsche section at the top of this picker; build the sheet so a section can be inserted.

Phone week view collapses empty slots: each day shows only slots that have items plus an add button; breakfast and snack are hidden for a day until used or toggled on. Desktop: 7-column grid at the lg breakpoint.

There is no status or cooked step: items dated today or earlier count as eaten history (history issue); to correct history, delete the item. Concurrent edits by both users are last-write-wins; no locking or conflict UI.

This issue owns the plan data module src/lib/server/plan.ts (create, move, duplicate, reorder, update note/cook, delete) and the shared assign sheet (day + slot picker) reused by requests, search and suggestions. meal_id and cook_user_id are verified to belong to the caller's household.

## Open questions
