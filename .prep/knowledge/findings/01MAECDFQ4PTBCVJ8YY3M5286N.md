---
type: finding
title: Checker-script results (throwaway, not committed)
description: '- **Setup:** Playwright with `devices[''iPhone 13'']` and hasTouch on `pnpm dev --port 5199`, against the throwaway database `mi_ds2b_98558` (now dropped).'
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
---

- **Data:** seeded like the e2e fixture, plus a very long meal name, long tag names, two requests, two items planned today and one past item.
- **Routes:** every listed route, plus /meals?archived=1, /meals/<id>/edit, the /meals/new error state and the /settings/data preview and error states.
- **Overlays:** the plan picker and item sheets, day picker, archive dialog, all tags dialogs with the open Select and Combobox, the category dialog, and the requests and surprise assign sheets.
- **375px, light and dark:** zero targets under 44px, zero horizontal overflow on html and overlays, and no title/close intersection.
- **1024px coarse pointer:** icon-touch and close buttons are 44px.
- **1280px fine pointer:** icon-touch buttons are 36px, close buttons are 44px, and there is no overflow.
- **Console:** no errors.
- **Screenshots:** in /private/tmp/claude-501/s/976780392721/scratchpad/ds2b/shots. The script is /private/tmp/claude-501/s/976780392721/scratchpad/ds2b/check.mjs and the seed is seed.mts in the same folder.
