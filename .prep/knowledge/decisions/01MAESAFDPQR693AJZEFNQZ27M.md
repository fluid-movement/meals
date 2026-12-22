---
type: decision
title: The link prefill waits one tick after mount
description: On `/meals/new?url=…` the fields mount with the server's values and are then replaced by the draft.
date: "2026-12-22"
issue: 01MAERJX26TA7GYZNZZ6MK2HYB
scope:
  - src/lib/components/meals/meal-fields.svelte
---

Without the wait, the discarded fields would still fetch the link and show a prefill toast.
