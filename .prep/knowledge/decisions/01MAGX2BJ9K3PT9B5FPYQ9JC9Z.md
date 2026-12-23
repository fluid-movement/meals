---
type: decision
title: Rows can archive a meal, after the same question as on the meal page
description: Criterion 7 asks for archiving from a row; before, only the meal page had it.
date: "2026-12-23"
issue: 01MAFKTZZD59R8ZKQTZSFV6A6S
scope:
  - src/lib/components/meals/archive-dialog.svelte
---

Both pages share `ArchiveDialog`. Its title now names the meal, because in a list it is not obvious which one is meant.
