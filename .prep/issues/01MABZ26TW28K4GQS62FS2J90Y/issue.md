---
title: Dashboard with meal stats
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MABZ26323R3A11TE7TRXRNM9
  - 01MABZ26CJN844P74ZB09AHHJR
---

Fun dashboard (Statistik) computed on read from meals plus planned items dated today or earlier. Only stats derivable from meals and the plan:
- most eaten meals, all-time and last 30 days (top 5)
- tag/category breakdown of eaten items over the last 90 days (e.g. by Küche)
- variety score: distinct meals / eaten items over the last 30 and 90 days
- forgotten favourites: liked meals not eaten in 90+ days (or never)
- library counts: active meals, never-eaten meals, liked meals
- the suggestions issue's Wiederentdecken strip
No streaks and no eating-out stat (there are no label items). Archived meals count in past stats but not in forgotten favourites or library counts. Charts readable on mobile; each section has a German empty state.

## Open questions
