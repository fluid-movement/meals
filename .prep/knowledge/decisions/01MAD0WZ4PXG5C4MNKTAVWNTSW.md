---
type: decision
title: Playwright globalSetup runs before the project webServer
description: The webServer is set on the chromium project, so Playwright runs e2e/global-setup.ts (recreate, migrate, seed the Postgres e2e DB) before starting the app. The old webServer-first ordering no longer applies.
date: "2026-12-21"
scope:
  - playwright.config.ts
supersedes:
  - 01MAC30MQG8TAFYXVJP20YGS1J
---


