---
type: decision
title: Duplicate link on /meals/new is a 44px target
description: The link to the existing meal in the "Gibt es schon!" alert stands alone in a list item and was 20px tall.
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
scope:
  - src/routes/meals/new/+page.svelte
---

It is now `flex min-h-11 items-center`. Earlier sweeps never opened this state.
