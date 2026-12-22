---
type: finding
title: Long-name measurements
description: '- **Data:** a 72-character unbroken name for a tag, a category and a meal, plus a 77-character multi-word tag and a long multi-word meal name.'
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
---

- **Passes:** 375px touch and 1280px, each in light and dark, on `pnpm dev`; 69 states per pass.
- **States:** rename, merge (also swapped and with the Combobox open) and delete for every tag; category rename, merge select and delete; requests assign sheet; plan item and picker sheets; meal archive dialog; and /tags, /requests, /plan, /plan/<today>, /meals, /search, the meal page and meal edit.
- **Checked:** html and overlay overflow, content past the overlay's right edge, and title/close intersection.
- **Result:** 0 of 69 failing in all four passes, with no console errors.
- **Original sweep:** the earlier 375px route script, rerun in light on the same data, found no target under 44px, no overflow and no title/close intersection.
- The scripts are not committed.
