---
type: decision
title: The target of a tag merge is a normal Select; the Combobox goes
description: The Select jumps by typing; combobox, command, popover and input-group are deleted. Default, not confirmed by the user (O5).
date: "2026-12-22"
issue: 01MAFKV08DH47NWMY18X7WXQX8
scope:
  - src/routes/tags/**
  - src/lib/components/**
supersedes:
  - 01MAEAYPD5WK8C1H0XZGRYNS11
---

The Combobox had one user, the target of a tag merge, and about 790 lines behind it. The Select jumps to an entry by typing. Lost: the search inside that one list.

Default, not confirmed by the user (O5). If they say no, the Combobox and its kit folders stay.
