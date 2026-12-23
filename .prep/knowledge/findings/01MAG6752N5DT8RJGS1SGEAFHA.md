---
type: finding
title: Limits of a backup that remain
description: '- A meal with about 11,000 links or more exceeds Postgres'' parameter limit and ends as a server error with nothing stored (seen with 12,000).'
date: "2026-12-23"
issue: 01MAFKTZ4HF2NPGVG3CQ43M1S6
---

The forms use the same insert, so the app cannot have stored such a meal.
- `normalizeName` is quadratic in combining marks: 40,000 marks in one backup name took 0.4 s, so a name of several MB would block the process. Only a crafted file has this.
- A backup of 1.2 million junk rows is refused after 1.7 s, with one error per row.
