---
type: finding
title: The existing item sheet e2e could click the wrong item
description: On desktop, the empty slots of `/plan` appear only after hydration and move the items.
date: "2026-12-22"
issue: 01MAEK3D51Y4V0WK4FBMNTC7WH
---

A click right after `page.goto('/plan')` could hit the item above. Adding the two new tests changed the order enough that the test failed in most full runs: logging showed it opened "Golden Curry" (created by the golden path test) and later compared the note of "Spaghetti Bolognese". The same failure occurred with the old `src` and the new e2e file, so the app change is not the cause. The test now waits for an empty slot's button before clicking and addresses the sheet by the meal's name; five full runs in a row passed.
