---
type: finding
title: 'Low 10: screen reader labels'
description: '- The toast region is labelled "Notifications alt+T" in English on every page (Sonner''s default; `src/lib/components/ui/sonner/sonner.svelte` does not override it).'
date: "2026-12-22"
issue: 01MACH4NXCETDM2QMG1ZQTGHKJ
---

- On `/tags` every row's buttons are just "Umbenennen", "Zusammenführen" and "Löschen", without the tag name. Category rows use the same code.
- The search field in the merge combobox has no label; my scan found only its placeholder.
- The 404 page has no `h1`.
