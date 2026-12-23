---
type: finding
title: Throwaway UI check
description: '60 extra meals, 375x740 touch, 700x800 touch, 1280x800 mouse (dark): the picker''s title, search field and close button were inside the viewport; no button under 44px on touch on /plan, /meals, /search, /requests, /tags and a meal page (`[data-slot=button]` only); the wish toast ended above the tab bar and the header''s "Neu" button took a tap while it showed; no console errors.'
date: "2026-12-22"
issue: 01MAFKTX736E1HVDQFWP79XNHD
---

With a mouse the `icon-touch` buttons are 36px, as allowed. The script was deleted. `pnpm dev` was not checked.
