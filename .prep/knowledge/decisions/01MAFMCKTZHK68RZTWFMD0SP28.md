---
type: decision
title: Two meals are the same by import ID or name, never by a shared link
description: external_id, else folded name with active before archived; a match by link alone is a conflict and is not written (user, 2026-12-22, O2).
date: "2026-12-22"
issue: 01MAFKTZ4HF2NPGVG3CQ43M1S6
scope:
  - src/lib/server/import.ts
  - src/lib/server/meals.ts
---

The user, 2026-12-22 (O2): "Not the same meal". Only the import ID or the name identifies a meal; a row that matches a stored meal by link alone is reported as a conflict and not written.

- One rule everywhere: `external_id`, else the folded name, active before archived.
- One stored meal can be claimed by one row only. Before, two rows could overwrite the same meal and one was lost.
- Two rows of one file that share only a link are two meals.
- This changes in 01MAC6G3P08QB1TH9Q5F4KB6BS what counts as a duplicate; a repeated row is still skipped in every mode, but a shared link no longer makes a repeat, and active comes before archived instead of oldest first. Its definition of a conflict between fields stays.
- Defaults, not confirmed by the user: a meals file does not change the category of an existing tag (O12); a matched archived meal stays archived, and the report says so (O15).
