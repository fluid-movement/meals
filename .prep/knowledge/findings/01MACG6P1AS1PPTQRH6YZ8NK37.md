---
type: finding
title: 'LIKELY ISSUE 8: native `<select>` left in two places despite shadcn'
description: src/lib/components/meals/tag-picker.svelte:204-213 (category when adding a tag), src/routes/tags/+page.svelte:56 and its use at lines 221, 266 and 316 (category in rename dialog, merge target, merge-category target).
date: "2026-12-21"
issue: 01MACF4H3V5G146HCSZTHZZY3N
---

No shadcn `select` component exists under src/lib/components/ui (button, card, dialog, dropdown-menu, input, label, sheet, sonner, textarea only), so a `select` has to be added first.
