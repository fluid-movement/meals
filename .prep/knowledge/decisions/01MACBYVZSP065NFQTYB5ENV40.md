---
type: decision
title: Suggestions resolved server-side, accepted client-side, created only on save
description: The endpoint maps cuisine, category and keyword names through `resolveTag` (household-scoped, aliases included).
date: "2026-12-21"
issue: 01MABZ25ACNAYZ5D69CQV65GP9
scope:
  - src/lib/server/metadata-tags.ts
  - src/lib/components/meals/tag-picker.svelte
---

Existing tags keep their id and display name, and new names come back as `{ id: null }`. `TagPicker` shows them as dashed "Vorschläge vom Link" chips that the user can dismiss. Tapping a chip adds it to the picked list. A new name is created only on save via the existing `applyPickedTags` → `createTag` path, which resolves through `resolveTag` again. At most 10 suggestions are returned, each at most 40 characters, deduped by normalized name. Keywords and other text fields are split on commas.
