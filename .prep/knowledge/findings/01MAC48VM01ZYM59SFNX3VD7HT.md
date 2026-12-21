---
type: finding
title: SvelteKit `?/action` replaces the page query
description: '- An action URL of `?/restore` on `/meals?archived=1` posts to `/meals?/restore`, and the page that renders afterwards has lost `archived=1`.'
date: "2026-12-21"
issue: 01MABZ24GCWWPQQN4QVS6XH7Y7
---

- Putting the query before the action (`?archived=1&/restore`) keeps it. Confirmed with the Playwright smoke test.
