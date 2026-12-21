---
title: 'Design system 2b: touch-size variants, Badge, Alert and Button href'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MACFTT7Z79H87BZB5NSTRG7C
tags:
  - ui
priority: high
---

Design system, part 2b (touch sizes and remaining replacements), after the form controls of 01MACFTT7Z79H87BZB5NSTRG7C (DS2a): give buttons, icon buttons and close buttons touch-size variants so callers stop overriding them, and replace status pills, inline alerts and the button-styled anchor with shadcn components.

**1. Add badge and alert with the shadcn-svelte CLI.** Run `add badge alert` once without `-y`/`--overwrite`; existing ui/ files are not overwritten, the `tailwind-variants` version stays unchanged, and generated English strings are translated into `de.ts`.

**2. Status pills → `Badge`.** "Heute" in `day-card.svelte`, `meals/[id]/+page.svelte`, `requests/+page.svelte`, `settings/data/+page.svelte`, tags. Use `variant="secondary"` or a theme token (no literals); the "Heute" Badge must fit the dense day-card header at 375px.

**3. Inline alerts → `Alert`.** `login/+page.svelte`, `meals/new/+page.svelte`, `meals/[id]/edit/+page.svelte`, `settings/data/+page.svelte`. shadcn Alert has `role="alert"` (assertive): use it (destructive variant) only for errors and the existing alert regions; non-error notices (e.g. `backupNotice`, info banners on /settings/data) use Alert with `role="status"` or stay as they are. The login page keeps exactly one `role="alert"` on a failed login (the auth e2e relies on `getByRole('alert')`). The tags page banner is already gone (removed by 01MACG9DCNRTREJD2JHVMMDQVF); do not reintroduce it.

**4. Anchor styled as a button in `plan/rediscover-strip.svelte` → `<Button href>`.**

**5. Touch-size variants (M4, M5; measured at 375px; user decision: variants, not a new default).** Button default `h-9` and `icon` `size-9` (`ui/button/button.svelte`) stay unchanged so dropdowns and dense desktop UI do not shift. Add `touch` (`h-11 px-5 text-base`) and `icon-touch` (`size-11 pointer-fine:size-9`) sizes in the button `tv()`, and migrate the repeated `press h-12 rounded-full px-6 text-base` (or similar, ~21-60 call sites) to `size="touch"`; all phone-facing buttons use the touch variants. The desktop shrink uses `pointer-fine:` (Tailwind v4) or `[@media(pointer:fine)]`, never `lg:`, so iPads, landscape phones and touch laptops keep 44px. Sheet and Dialog close buttons (`ui/sheet/sheet-content.svelte`, `ui/dialog/dialog-content.svelte`, today `icon-sm` 32x32) become `size-11`, and Sheet/Dialog headers get `pr-12` so long titles never run under the close button. `day-card.svelte` `iconBtn` (40x40, `lg:size-8`) → `icon-touch`; `min-h-11` on the day-name link (~28px today); the desktop logo link in `+layout.svelte` (32px) at least 44px tall.

**6. No overflow at 375px.** The larger targets add up in dense rows (day-card header with day link, icon buttons and the "Heute" Badge; tags rows with edit/merge/delete; meal-list-item; page header with long names; tag-picker new-tag row; merge dialog row with Combobox and swap button). Every route and every open sheet/dialog fits 375px without horizontal scrolling; wrap or stack rows as needed.

Theme via CSS variables in `layout.css`; no per-file colour literals; follow `.agents/skills/shadcn-svelte/rules/styling.md` for variants. German labels/aria-labels from `de.ts`, informal "du". No emojis; lucide icons only. No visible text changes.

## Open questions
