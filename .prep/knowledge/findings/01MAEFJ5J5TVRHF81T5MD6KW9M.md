---
type: finding
title: Full sweep with long values
description: '- **Values:** 72 characters, unbroken, for meal, category, tag, tag alias, user display name (also as cook and requester), meal, plan and wish notes, book title and page, login name, search text and import fields.'
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
---

Links used a 60-character host label and a long path; one image URL was broken.
- **Routes:** every page route, plus archived meals, empty search results, a failed login and a 404 page.
- **Overlays:** more menu; meal picker with quick create; item, move, duplicate and assign sheets (/plan, /search, /surprise, /requests); archive dialog; and all tag and category dialogs with their Select and Combobox lists and the rename collision error.
- **Other states:** both duplicate alerts, picked and new tags, active search chips, and import preview, errors, wrong format and backup.
- **Checked:** page and overlay width, off-screen controls, text leaving any ancestor box, title/close collision, and 44px targets at 375px.
- **Result:** 0 of 82 failing in each of the four runs. The only console errors were 404 and 409 responses, which I attribute to the deliberate unknown route and name conflicts.
