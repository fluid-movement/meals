---
type: decision
title: 'File picker: hidden input out of the tab order, a Button as the only control'
description: The input is `sr-only` with `tabindex="-1"`, so there is no invisible second tab stop.
date: "2026-12-22"
issue: 01MACFTVFNSF79V5M6J90Z48G9
scope:
  - src/routes/settings/data/+page.svelte
---

The Button calls `input.click()` and is described by the filename (`role="status"`). The `Datei` label stays on the input, so clicking it opens the chooser and the golden path's `getByLabel(de.data.file, { exact: true }).setInputFiles` still finds it.
