---
type: finding
title: 'Medium 5: a typed tag is dropped without a word if "Hinzufügen" was not tapped'
description: '- Repro: on `/meals/new`, type a name and "Vergessen" under "Neuer Tag", then tap Speichern.'
date: "2026-12-22"
issue: 01MACH4NXCETDM2QMG1ZQTGHKJ
---

The meal is saved without the tag and without a hint. After a validation error the half-typed tag is cleared too.
- Fix: add the pending text on submit in `src/lib/components/meals/tag-picker.svelte`.
