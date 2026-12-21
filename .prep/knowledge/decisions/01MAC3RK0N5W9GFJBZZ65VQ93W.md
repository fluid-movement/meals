---
type: decision
title: Public paths and the allowlist sit in one pure module
description: '`routeAccess(pathname)` returns `public`, `auth-api`, `blocked` or `protected`.'
date: "2026-12-21"
issue: 01MABZ23TXRT6AT5VKRKQ3HMBK
scope:
  - src/lib/server/route-guard.ts
---

- **Public:** `/login`, `/logout`, `/healthz`, the PWA files (`/manifest.webmanifest`, `/manifest.json`, `/service-worker.js`, favicons, `/apple-touch-icon.png`, `/robots.txt`), and everything under `/icons/` and `/_app/`.
- **Allowlist:** exact matches only, so `/api/auth/sign-in/email/` and `/api/auth` are blocked.
- **When the PWA issue lands:** add its real file names here.
