---
type: decision
title: 'Tags: merge keeps old name as alias; categories optional'
description: 'tag(household_id, name, normalized, category_id nullable), unique per household on normalized name. Merge A into B in one transaction: repoint meal_tag with INSERT OR IGNORE, delete A, store A''s name as tag_alias on B so imports using the old name resolve. B keeps its name and category (inherits A''s if it has none). Category merge moves tags and merges resulting same-name duplicates. Deleting a category nulls its tags'' category. Merge UI shows affected meal count; suggest likely duplicates by singular/plural and edit distance 1-2.'
date: "2026-12-21"
scope:
  - '**'
---


