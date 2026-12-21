---
type: decision
title: Page-header emojis dropped without a substitute
description: The emojis next to page titles (`PageHeader emoji=…`) were purely decorative, and the nav already shows each area's icon, so I removed the `emoji` prop rather than adding an icon prop.
date: "2026-12-21"
issue: 01MACF6J8EADEYJ3HZ7A5257SG
scope:
  - src/lib/components/app/page-header.svelte
---

I also removed these decorative emojis without a replacement:
- the 👋 on home
- the 🙈 on the duplicate warning
- the ✨ next to "Mehr Details"; the chevron stays
- the 🥨 hero on the offline page
