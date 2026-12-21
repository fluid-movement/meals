---
type: finding
title: Playwright starts the webServer before globalSetup
description: '`createGlobalSetupTasks` in `node_modules/playwright/lib/runner/index.js` runs plugin setup (webServer) before `globalSetups`.'
date: "2026-12-21"
issue: 01MABZ1BW46E9GB9KXTYFV8GNX
---

Global setup therefore cannot prepare the DB before the app starts. The app creates the schema itself (because of `ALLOW_EMPTY_DB=1`), and global setup re-applies migrations, which does nothing when the schema is already there.
