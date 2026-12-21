---
type: decision
title: 'Playwright: project webServer runs the built app after global setup recreates and seeds the e2e DB'
description: webServer (pnpm run build && node build, PORT 4173, ORIGIN http://localhost:4173) is configured on the chromium project so it starts after globalSetup. e2e/global-setup.ts recreates, migrates and seeds the Postgres e2e database (E2E_DATABASE_URL); the app migrates itself on startup. No DATA_DIR or ALLOW_EMPTY_DB.
date: "2026-12-21"
scope:
  - playwright.config.ts
  - e2e/**
supersedes:
  - 01MAC30MQGQDPXWM9VVK5GDE04
---


