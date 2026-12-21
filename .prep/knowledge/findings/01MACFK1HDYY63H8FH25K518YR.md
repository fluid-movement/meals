---
type: finding
title: Inventory of installed shadcn components (context for all "has a shadcn equivalent" findings)
description: '`src/lib/components/ui` contains only: button, card, dialog, dropdown-menu, input, label, sheet, sonner, textarea.'
date: "2026-12-21"
issue: 01MACF4H1GCEYW8A1D876H64R9
---

**Not installed**: select / native-select, checkbox, switch, radio-group, toggle / toggle-group, tabs, badge, collapsible / accordion, alert, field, skeleton, spinner. components.json style is "maia" (large radii by design). `.agents/skills/shadcn-svelte/rules/forms.md:41-43` says dropdowns → `Select`, native HTML select → `native-select`.

---
