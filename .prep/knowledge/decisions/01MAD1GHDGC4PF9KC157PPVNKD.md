---
type: decision
title: No native selects; shadcn Select/Combobox; ToggleGroup never carries form values
description: 'The user dislikes native selects: no <select> or NativeSelect anywhere. Short lists use the shadcn Select (trigger label derived from the options, a ''none'' sentinel for empty choices, posted Selects start from a valid value); long lists such as the tag merge survivor use a searchable shadcn-style Combobox (Popover + Command). Posted chip values use RadioGroup with name; Toggle/ToggleGroup are only for client state (bits-ui ToggleGroup has no name or hidden input) and single-select groups ignore an empty value, so tapping the selected chip again keeps it selected.'
date: "2026-12-21"
scope:
  - '**'
---


