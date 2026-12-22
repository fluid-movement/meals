---
type: decision
title: Typed tags are added in the form's `formdata` event
description: The handler runs the same `addNew()` as "Hinzufügen" and writes the picked tags into the form data, replacing the `tag` entries.
date: "2026-12-22"
issue: 01MAERJX26TA7GYZNZZ6MK2HYB
scope:
  - src/lib/components/meals/tag-picker.svelte
---

The hidden inputs stay, because a submit before hydration needs them.
