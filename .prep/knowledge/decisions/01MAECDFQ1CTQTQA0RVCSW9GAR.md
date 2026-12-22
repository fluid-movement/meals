---
type: decision
title: Other tap-target fixes the 375px sweep found
description: '- **Combobox search input:** `ui/command/command-input.svelte` measured 42px, because its 44px InputGroup has a border.'
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
---

The group is now `h-auto` and the input is `h-(--field-height)`, so the input is 44px and the group 46px.
- **Meal name link on /requests:** it is a heading link, not an inline paragraph link, and was 28px tall. It is now `flex min-h-11 items-center` with a truncating inner span.
- **Desktop logo link:** got `min-h-11`.
