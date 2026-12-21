---
title: Add touch-size defaults and fix tap targets under 44px
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACFTT7Z79H87BZB5NSTRG7C
tags:
  - ui
---

**M4 (measured at 375px).**
- `src/lib/components/plan/day-card.svelte:46-47`: `iconBtn` is `size-10` (40x40) for the slot add button and reorder buttons on phones, `lg:size-8` (25-32px) on desktop.
- `day-card.svelte:61-65`: day-name link ("Mo 21.12.") is about 28px tall.
- `src/lib/components/ui/sheet/sheet-content.svelte:49` and `ui/dialog/dialog-content.svelte:42`: close button `size="icon-sm"` = 32x32.
- `src/routes/+layout.svelte:68`: desktop logo link 207x32 (low).
- Expected: `size-11` (44px) for icon buttons on touch layouts (`lg:size-9` acceptable with a pointer), `min-h-11` on the day link, 44px close buttons in Sheet and Dialog.

**M5.** Defaults are below touch size and every caller overrides them: `ui/input/input.svelte:29,42` `h-9`; `ui/button/button.svelte:22-28` default `h-9`, `icon` `size-9`. The string `press h-12 rounded-full px-6 text-base` (or similar) is repeated about 60 times. Field radii differ: Input `rounded-4xl`, Textarea `rounded-xl` (`ui/textarea/textarea.svelte:18`), selects `rounded-md`.
- Expected: add a touch size to the shadcn Button variants (e.g. `size="touch"` / `"icon-touch"`) or raise the defaults to 44px, and make Input default 44px; replace the repeated per-call overrides with the variant. One shared field radius for Input, Textarea and Select, set via theme CSS variables in `src/routes/layout.css`.
- Follow `.agents/skills/shadcn-svelte/rules/styling.md` for customizing variants. Mobile-first at 375px; no emojis, lucide icons only; no visible text changes.

## Open questions
