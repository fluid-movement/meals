---
type: decision
title: The worker saves whole pages only, in a cache that belongs to no build
description: 'No data cache: the app asks for the page after its data; build files stay while a saved page needs them; only the login page and the logout delete saved pages.'
date: "2026-12-22"
issue: 01MAFKTYVTYBVSNNXNCBK0JT13
scope:
  - src/service-worker/**
  - src/lib/sw/**
supersedes:
  - 01MACBBMZD3WKT2EWAW47FQAMS
  - 01MACBBMZE09GJAV30GFG5J5YD
  - 01MAD2F3269225Y69T3FMMWRRM
  - 01MAENTQZ493M866G9NPTEP647
  - 01MAD2F32822CHNBVX970BJD8S
  - 01MACBBMZDSK0VS56TVE6VAQ5A
---

Every deploy deleted all offline copies, pages opened by a tap had none, and a heart set online was missing offline, because page and data were stored as two halves.

- The worker stores only whole pages, in `data-pages`, which belongs to no build. It is the one place for saved pages; data requests are not touched.
- The app asks for the open page after its data is applied. The worker numbers page requests and saves an answer only if no later one was dealt with and the files of its build are stored.
- Build files stay in `static-<build>` while a saved page names that build (`data-build` in `app.html`). The new worker takes over at once and never deletes a newer build.
- A page load that fails or takes over 3 s gets the saved page, marked `data-stale`.
- Only an answer 200 of `/login`, and the logout, delete the saved pages. This changes the wording of 01MAC29TXVX8QX5SZKNWQP1DD0: a redirect or a 401 no longer does. 01MACBBMZG42D97REVFR4X9EDH changes in part: the menu posts no message to the worker before the logout.
- Defaults, not confirmed by the user: visited in any way counts, offline taps may be full page loads (O7), the 50 pages opened last are kept (O14).
