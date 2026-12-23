---
type: decision
title: The reorder buttons use `aria-disabled` at the ends of the list
description: '`disabled` drops the keyboard focus when the item reaches the first or last place.'
date: "2026-12-22"
issue: 01MAFKTYA266S2HBN9N63EZ79H
scope:
  - src/lib/components/plan/item-form.svelte
---

The button looks and is announced as disabled, and its click handler stops the submit.
