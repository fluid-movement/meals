---
type: decision
title: No native selects; shadcn Select; ToggleGroup never carries form values
description: Choices use the shadcn Select, which jumps by typing. The Combobox was removed on 2026-12-23. ToggleGroup is for view state only.
date: "2026-12-23"
scope:
  - '**'
supersedes:
  - 01MAD1GHDGC4PF9KC157PPVNKD
---

The rule is unchanged; only the Combobox is gone. Its one user, the target of a tag merge, is a Select now (issue 01MAFKV08DH47NWMY18X7WXQX8).
