---
type: finding
title: The service worker still downloads the editor in the background
description: It stores all build files when it installs (`PRECACHE` in `src/service-worker/index.ts`), so every device fetches the editor once per build.
date: "2026-12-23"
issue: 01MAH6EY1HB8MADSCW42QN9TMR
---

Read from the code, and left as it is: excluding it would be a change to the worker.
