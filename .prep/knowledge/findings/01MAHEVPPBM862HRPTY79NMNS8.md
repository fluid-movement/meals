---
type: finding
title: The running dev server needs a restart
description: Migrations run only when the server starts.
date: "2026-12-23"
issue: 01MAHCQKPXZQ6R8JA98XMH4RSQ
---

The local database `meal_inspo` had no `website` table when I finished, so on the dev server on port 5173 Quellen and saving a meal with a link will fail until it is restarted. I left it running, as asked.
