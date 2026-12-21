---
title: Meal requests queue
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MABZ24GCWWPQQN4QVS6XH7Y7
  - 01MABZ25TX0VEKT8SY00NWPKYA
priority: high
---

Either user can request a library meal (no free-text requests: if the meal does not exist, create it first). Requests appear on a shared list (Wünsche) showing who requested it and when, with an optional note. Requests can be removed.

Duplicates: there is at most one open request per meal. Requesting a meal that already has an open request (by either person) is a no-op that keeps the first request unchanged (no note appended) and shows "schon gewünscht".

Planned hint: if the requested meal has a planned item from today onward, the list shows "geplant am <Tag>" for the earliest such date; the request stays until it is assigned from the list or removed.

Assign: from the list a request can be assigned to a day and slot with the planner's assign sheet. Assigning creates the planned item through the planner's data module (src/lib/server/plan.ts) and deletes the request in one transaction. Deleting that planned item later does not restore the request.

Planner picker: this issue adds a "Wünsche" section at the top of the planner's slot picker listing open requests; picking one assigns it (same as above).

Archived meals: archiving a meal deletes its open requests (meals issue); requests never show archived meals. Meal and request ids are verified against the caller's household.

## Open questions
