---
type: decision
title: 'Field token: `--radius-field` is half of `--field-height`'
description: '`:root` defines `--field-height: 2.75rem` and `--radius-field: calc(var(--field-height) / 2)` (22px).'
date: "2026-12-22"
issue: 01MACFTT7Z79H87BZB5NSTRG7C
scope:
  - src/routes/layout.css
  - src/lib/components/ui/input/**
  - src/lib/components/ui/textarea/**
  - src/lib/components/ui/select/select-trigger.svelte
  - src/lib/components/app/combobox.svelte
  - src/lib/components/ui/command/command-input.svelte
---

Input, the Select trigger and the Combobox trigger use `h-(--field-height) rounded-(--radius-field)`; the Textarea uses the same radius. Single-line fields are therefore fully pill-shaped, as before. All fields share one computed radius, and a multi-line textarea gets 22px corners instead of a 3.25rem pill, close to its old `rounded-xl` (28px). The tokens are plain `:root` variables, used through arbitrary utilities, so a checker can read them with `getComputedStyle`. Every `<Input>` call site lost `h-12`/`h-11` and `text-base`, including login, the meals filter, search, surprise, request-button, meal-picker-sheet, meal-fields, tag-picker, tags and assign-sheet. Fields are now 44px; nearby Buttons still have `h-12`, which DS2b's sweep will cover.
