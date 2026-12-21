---
type: finding
title: '`shadcn-svelte add` overwrites existing components when run with `--overwrite`'
description: It has no flag to skip files that already exist.
date: "2026-12-21"
issue: 01MABZ25TX0VEKT8SY00NWPKYA
---

Without `--overwrite` it stops at an interactive prompt (this happened while adding `sheet`, because `button` exists). Back up or `git checkout` the overwritten files afterwards, and translate the English sr-only labels in generated components.
