---
type: decision
title: Every write to household data goes through householdWrite
description: 'One transaction under one lock per household; no other application lock and no row lock. Data functions take ReadDb, and ok: false rolls back.'
date: "2026-12-22"
issue: 01MAFKTY18Q47CNP9JZKN04PRR
scope:
  - src/lib/server/**
  - src/cli/**
supersedes:
  - 01MACXFD3GQRES7V9NSRR11CPQ
  - 01MAD0AWRNJBVNGVVQVXH9JZFK
  - 01MAEKRB425SCPKYC57GWRW7CZ
  - 01MAEKRB47JDWJHQVHZYF1BKPY
  - 01MAEMBQ4KHA13V0B1K6C3NJ0G
---

Three advisory locks with a fixed order, plus row locks, had grown one collision at a time, and one hole was left (`setCategory`). With all three locks on one key and all row locks removed, 686 of 686 server tests passed.

- `householdWrite` takes the lock first. No other application lock and no row lock exists; the migration lock at startup is separate.
- The type `ReadDb` enforces it: data functions cannot write without the wrapper.
- `ok: false` rolls back; a swallowed query error throws; nested calls use the transaction they are given.
- Exceptions: creating a household or a login, and the export's read-only snapshot. The CLI's delete and link use the wrapper.
- 01MAEKRB49JDJ7Q7WKBPSVZ97E keeps its rule (a meal and its tags in one transaction) and changes its lock. `toggleLike`, kept as a test helper by 01MAD45765430ZYH5J94GH8FCT, goes.
- Cost: every write waits while an import runs (3.7 s for 2,000 meals).
