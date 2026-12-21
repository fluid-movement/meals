---
type: decision
title: SvelteKit 3 has no web-manifest module, so the manifest is a static file
description: In kit 3.5.3, `$app/manifest` only exports the build file lists (`immutable`, `assets`, `prerendered`, `routes`), and it replaces `$service-worker`.
date: "2026-12-21"
issue: 01MABZ27HHYECMEGK0TERYTG4H
scope:
  - static/manifest.webmanifest
  - src/app.html
---

So the web manifest is `static/manifest.webmanifest`, linked from `src/app.html` as `/manifest.webmanifest`. Kit 3 has no `%sveltekit.assets%` placeholder, only head, body and nonce. The service worker uses `self` from `$app/service-worker`, `immutable` and `assets` from `$app/manifest`, and `version` from `$app/env`. I checked all of these in `node_modules/@sveltejs/kit/types/index.d.ts`.
