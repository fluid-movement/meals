---
title: 'Suggestions: not-had-in-a-while and Surprise us picker'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MABZ26323R3A11TE7TRXRNM9
  - 01MABZ2523GMZZG4XS02GHYJV0
---

Suggestion list: open requested meals first (oldest request first), then 'not had in a while' meals scored from past planned items. Excluded everywhere: archived meals and meals already planned from today through today+7.

Scoring: one pure, unit-tested function scoreMeals over history derived from planned items: weight = staleness x liked bonus (meal.liked); never-eaten meals rank high; meals eaten in the last N days (constant, e.g. 14) are excluded; honours tag/time/effort filters (reusing the search filter builder). Requested meals are not scored, they are listed first. Takes an injected `today` (YYYY-MM-DD string) and an injected random source; never reads the clock or Math.random.

UI: a 'Wiederentdecken' strip (top few suggestions) in the planner's empty day view and the slot picker below the Wünsche section; a 'Überrasch uns' page with weighted random pick, reroll, and accept which opens the planner's assign sheet. The dashboard issue embeds the strip.

Tiny libraries: when fewer candidates exist than asked for, show what exists; with none, show an empty state pointing to "Gericht anlegen" and "Importieren".

## Open questions
