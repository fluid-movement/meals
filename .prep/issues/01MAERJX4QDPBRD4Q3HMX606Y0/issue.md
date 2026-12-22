---
title: Suggestions from the whole library, and filters that survive quick taps
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
tags:
  - svelte
priority: high
---

Two problems found by the integration audit (01MACH4NXCETDM2QMG1ZQTGHKJ) on the pages that help find a meal.

1. **Suggestions ignore most of a large library (High 2).** `loadSuggestions` takes its candidates from `searchMeals`, which sorts by name and stops at 200. With 2000 meals "Überrasch uns" only ever offers the alphabetically first 200; the "Wiederentdecken" strip on `/plan`, `/plan/[date]` and `/stats` uses the same loader. Expected: every non-archived meal of the household that matches the filters is a candidate. The search page keeps its limit of 200 and its hint.
2. **Quick filter taps get lost (Medium 3).** On `/search` and `/surprise` each tap builds the new URL from the last loaded filters, so a second tap before the reply drops the first one; tapping one chip twice gives "dabei" instead of "nicht dabei", and a chip shows no reaction until the server replies. Expected: chips, effort, "Nur Lieblinge" and "Zurücksetzen" react at once, and every tap builds on the latest requested filters. The URL stays the source of truth: nav link, back/forward and bookmarks set the controls as today.

Out of scope: pagination of the search, scoring changes, the empty-state wording and the effort label (both in the planner/import/wording issue).

## Open questions
