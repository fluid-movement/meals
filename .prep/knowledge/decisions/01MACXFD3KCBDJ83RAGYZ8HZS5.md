---
type: decision
title: 'Playwright: a project-level webServer, so global setup runs first'
description: '- **Ordering:** a top-level `webServer` starts before `globalSetup`, as recorded in an earlier finding.'
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
scope:
  - playwright.config.ts
  - e2e/*
---

A project `webServer` (Playwright ≥1.66, so `@playwright/test` and `playwright` were bumped to ^1.66.1) starts after it.
- **Global setup:**
  - Drops and recreates `mi_e2e_<sha256(cwd) first 10>`, with one database per checkout so parallel worktrees on one server do not collide.
  - Migrates it and seeds the fixture through the real data modules.
  - Exports the seeded ids via `process.env.E2E_FIXTURE_IDS` (read with `fixtureIds()` from `e2e/fixture.ts`).
- **Fixture:** 12 meals, exactly two with "Suppe", umlauts in several. Tags are Vegetarisch, Italienisch and Schnell, with Italienisch in category Küche. There is one open request (Flammkuchen) and one planned dinner today (Europe/Berlin), which is always inside the current week. Two meals are liked.
- **Timezone:** `APP_TIMEZONE` and the browser `timezoneId` are set to Europe/Berlin.
