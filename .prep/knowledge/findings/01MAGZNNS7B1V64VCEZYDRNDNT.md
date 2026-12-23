---
type: finding
title: Further statements corrected in the same pass
description: '- A renamed tag keeps its old name as an alias too, not only a merged one.'
date: "2026-12-23"
issue: 01MAFKV08DH47NWMY18X7WXQX8
---

- There are two exports (meals and full backup), and a backup restores only into a household without meals.
- "Every query filters by `household_id`" is now limited to the app; the CLI's user commands do not.
- Search also matches notes; typo matching applies to names from 4 letters. Only the name columns use `normalizeName` (URLs have their own normalizer).
- "Nothing else deletes" saved pages now says "deletes them all": the 50-page limit drops old ones.
- A hard reload "does not remove" (was "bypass") a stale worker; browsers do bypass it for that one load.
- Test databases are dropped at the end of the run, not per spec file; not every server spec needs one; the client project also tests browser-only modules.
