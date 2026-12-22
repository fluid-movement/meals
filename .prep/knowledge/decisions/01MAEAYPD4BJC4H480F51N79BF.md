---
type: decision
title: Tags dialogs seed their Select values in `openDialog`, and stale ids fall back
description: '`openDialog` seeds the values each time a dialog opens: - Rename-tag Select: `renameCategory` is set to that tag''s `category_id`, or `none`.'
date: "2026-12-22"
issue: 01MACFTT7Z79H87BZB5NSTRG7C
scope:
  - src/routes/tags/+page.svelte
---

- Merge-category Select: `mergeCategoryTarget` is set to the first other category.

Both Selects bind through a getter/setter pair to derived values:
- Rename: an id that no longer exists shows "Ohne Kategorie".
- Merge: an id that is no longer offered becomes `''`, and the merge submit is disabled while it is `''`.

So a merged or deleted category id is never kept.
