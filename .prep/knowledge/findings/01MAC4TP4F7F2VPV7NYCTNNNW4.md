---
type: finding
title: Category merge cannot produce same-name tag duplicates
description: The brief says category merge "merges resulting same-name duplicates".
date: "2026-12-21"
issue: 01MABZ24RMC5VX40HXJB0CD22Y
---

The schema makes tag names unique per household (`tag_household_normalized_unique`), not per category, so that case cannot occur. `mergeCategories` therefore only moves the tags and deletes the source category. I did not add dead dedupe code. The tags decision may have assumed per-category uniqueness.
