---
title: Meal search page with tag include/exclude filters
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MABZ24RMC5VX40HXJB0CD22Y
  - 01MABZ26323R3A11TE7TRXRNM9
  - 01MABZ25MF1DC6QMTB990VB9XR
priority: high
---

Search page: text search over name and notes, filter by tags grouped by category, include and exclude (e.g. Hähnchen AND NOT Fisch), filter by max total time (prep + cook), effort and liked. Archived meals never appear. Results link to meal detail and show the heart (like-button component from the history issue) and quick actions: request (requests issue's request action) and assign to a day/slot (planner's assign sheet). The liked data, heart component and toggle action are owned by the history issue; this issue only consumes them for the liked filter and the result cards.

Performance: the search query must stay fast on a realistic library: a unit test seeds 2000 meals with tags and asserts a combined text + include + exclude + time query returns within 100 ms on the test machine (generous budget; add the indexes needed).

## Open questions
