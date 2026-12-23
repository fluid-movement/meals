---
type: decision
title: A form with a browser-checked input is `novalidate` where the browser could show a bubble
description: 'Changed: the planned-item update form (`maxlength` on a stored, possibly over-long value) and the login form (`required`; its action already refuses a missing name or password with `de.login.missing`).'
date: "2026-12-23"
issue: 01MAFKTYJRBAZW401FW1W1WT2P
scope:
  - src/**/*.svelte
---

The tag and meal forms already had it. The update form had no other browser check, and the action refuses the long note.

Left as they are, because no bubble can appear:
- `request-button.svelte`: the field starts empty, and `maxlength` stops typing before the browser ever finds it too long.
- `meal-picker.svelte`: the limited search field is not inside a form.
- `assign-form.svelte`: the submit button is disabled while the date is not valid, which also blocks submitting with Enter.
- Search and surprise number filters (`min="1"`): nothing submits them through the browser.
