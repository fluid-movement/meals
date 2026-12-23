---
type: decision
title: The import validates once and writes through the functions of the forms
description: One schema for the whole file, one write path, dry run = real run rolled back; a backup has no length or count limit (default O10, not confirmed by the user).
date: "2026-12-22"
issue: 01MAFKTZ4HF2NPGVG3CQ43M1S6
scope:
  - src/lib/server/import.ts
  - src/lib/server/export.ts
  - src/lib/import-export/**
supersedes:
  - 01MAC6G3NZK46B8G9VHCC98A1X
  - 01MAEKRB4T5WYA9H62JBHGKQGH
---

The import was a second data layer: its own validator, its own insert functions, and a dry run that predicted. The two layers disagreed, so a dry run could say ok and the import then fail.

- The published schema validates the whole file once (103 ms for 4.3 MB). Any error: nothing is written.
- Writes go through the functions the forms use. Only planned items and wishes of a backup are inserted directly, because the plan functions refuse archived meals. The dry run is the real run, rolled back.
- Values the database refuses (class 22, 23514, 54000) are one German error for the file; everything else is a server error.
- A backup has no length or count limit, so whatever the app exports can be restored (default O10, not confirmed by the user).
