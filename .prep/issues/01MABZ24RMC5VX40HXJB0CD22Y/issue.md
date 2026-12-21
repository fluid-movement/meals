---
title: Tags and tag categories with simple merge
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MABZ24GCWWPQQN4QVS6XH7Y7
priority: high
---

Create tags inline when editing a meal, optionally assign each tag a category (e.g. Hauptzutat, Küche); categories are created in the app. Tag management page (reached from the Mehr menu): rename, change category, delete, merge.

Normalization: tag and category names are normalized for uniqueness with the shared normalizeName from src/lib/normalize.ts (lowercase, trim, collapse whitespace, German folding ä->a, ö->o, ü->u, ß->ss, strip remaining diacritics).

Resolution: resolveTag(db, householdId, name) checks tag.normalized, then tag_alias.normalized. Creating a tag whose normalized name equals an existing tag or alias returns that tag instead of creating a new one.

Rename: renaming a tag stores the old name as a tag_alias of the same tag, so imports using the old name still resolve.

Merge per the tags decision: pick survivor, show affected meal count, one transaction, meal_tag repointed without duplicates, old name stored as tag_alias on the survivor (aliases of the source move too), survivor inherits the category if it has none. Both tag ids are verified to belong to the caller's household. Category merge moves tags and merges resulting same-name duplicates; deleting a category nulls its tags' category.

Duplicate suggestions on the management page, German-aware: names equal after stripping common German plural endings (-n, -en, -e, -s, -er) or umlaut folding, or Levenshtein distance 1-2 for normalized names of at least 5 characters.

Every id referenced in a write (tag, category, meal) is verified to belong to the caller's household.

## Open questions
