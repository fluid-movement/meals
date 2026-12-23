---
type: finding
title: 'Walk through the app: what was checked'
description: Built app, own database (dropped afterwards), 60 meals (3 archived), 27 tags, 3 categories, long names.
date: "2026-12-23"
issue: 01MAFKV08DH47NWMY18X7WXQX8
---

Each row below was screenshotted and measured for horizontal overflow at 375px and 1280px in light and dark. No page overflows. The only console errors were the expected ones (400 refused save, 404 unknown page, offline/503). The screenshots I looked at were a sample: contact sheets of most pages in one or two of the four combinations, not every one.

| Page | Checked |
| --- | --- |
| `/login` | renders; sign-in and logout work |
| `/plan` | week view, item sheet, meal picker sheet |
| `/plan/[date]` | day view |
| `/meals` | list, `?q=` with filter panel open; archive from the row menu with its dialog |
| `/meals/[id]` | long name, heart, wish |
| `/meals/[id]/edit` | render, save, refused save (image; servings and image): the first wrong field is focused and on screen |
| `/meals/new` | render, tag list closed/open/closed, refused save, draft across login (chips "Scharf" and the typed "Getippt" come back, list closed) |
| `/share?url=` | lands on `/meals/new`, "nothing found" toast |
| `/search?q=` | redirects to `/meals?q=` |
| `/requests` | render only (nothing tapped) |
| `/surprise` | render, roll |
| `/stats` | render only |
| `/tags` | rename, merge, delete and category dialogs; typing "nu" highlights "Nudeln" (desktop); finger swipe and tap choose a target (375px); swap; a merge in each direction |
| `/settings/data` | export via request, import preview and import |
| "Mehr" menu | render, logout |
| unknown page | styled 404 |
| offline page and saved copy | both shown with the worker offline |

Not tried: plan move, duplicate, remove and undo, planning from requests or surprise, restoring a backup, install as PWA.
