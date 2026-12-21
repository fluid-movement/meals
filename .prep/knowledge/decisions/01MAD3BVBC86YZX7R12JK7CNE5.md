---
type: decision
title: One concept-to-icon map in `src/lib/components/app/icons.ts`
description: 'Each concept has exactly one lucide icon: `icons.meal` (UtensilsCrossed), `icons.plan` (CalendarDays), `icons.wish` (HandHeart), `icons.like` (Heart), `icons.delete` (Trash), `icons.restore` (ArchiveArrowUp), `icons.schedule` (CalendarPlus), and so on.'
date: "2026-12-21"
issue: 01MACF6J8EADEYJ3HZ7A5257SG
scope:
  - src/lib/components/app/icons.ts
---

The slot types have their own `slotIcons`: Croissant, Salad, Soup and Cookie. Markup uses `<icons.x …/>` and does not import lucide directly, so "same icon for the same concept" holds in one place. Later issues should add new concepts here rather than import icons ad hoc. The only direct lucide imports are in the generated `ui/*` shadcn components (sheet, dialog, dropdown-menu and sonner, as the shadcn-svelte rules prescribe) and inside icons.ts itself.
