---
type: finding
title: A late page answer can arrive before the page listens
description: 'Read from the code, not reproduced, and unchanged by this issue: if a slow `/plan` load is answered from the cache at 3 s and the real answer arrives before the app has hydrated, the worker forgets that the page was stale and its REVALIDATED message may be lost.'
date: "2026-12-22"
issue: 01MAEK3D51Y4V0WK4FBMNTC7WH
---

The page would then show old data without a banner until the next focus.
