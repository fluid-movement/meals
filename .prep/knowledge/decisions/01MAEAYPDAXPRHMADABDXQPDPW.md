---
type: decision
title: Collapsible in meal-fields keeps its content in the DOM
description: '`Collapsible.Root bind:open` wraps a `Collapsible.Content` with no `{#if}`.'
date: "2026-12-22"
issue: 01MACFTT7Z79H87BZB5NSTRG7C
scope:
  - src/lib/components/meals/meal-fields.svelte
---

bits-ui 2.24.3 always renders the content div and sets `hidden` when closed, and Tailwind v4 preflight's `[hidden]` rule hides it despite `flex`. The collapsed inputs therefore still post. The trigger is a full-width button with `min-h-12`; its chevron is `icons.expand` (lucide ChevronDown), rotated by `group-data-[state=open]:rotate-180`.
