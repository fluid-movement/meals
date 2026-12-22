---
type: decision
title: Close buttons are `size-11` at every pointer; header padding is not the same on Sheet and Dialog
description: '- The close button is `size="icon"` plus `class="size-11"`.'
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
scope:
  - src/lib/components/ui/sheet/*
  - src/lib/components/ui/dialog/*
---

It does not use `icon-touch`, because close buttons must stay 44px on desktop too.
- Dialog.Header gets `pr-12`, as the brief said. Its content already has `p-6`, so the title ends 72px from the edge and the close button ends 60px from it.
- Sheet.Header has no outer padding, so `pr-12` (48px) would still overlap the close button (16–60px from the edge). I used `pr-16` there.
- I removed the item sheet's own `pr-8` on its title, because the header now handles it.
