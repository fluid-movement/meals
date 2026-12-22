---
type: finding
title: Playwright routes do see the service worker's own requests
description: With Playwright 1.66, `context.route` intercepts the worker's `fetch` calls and `request.serviceWorker()` is not null for them.
date: "2026-12-22"
issue: 01MAEK3D51Y4V0WK4FBMNTC7WH
---

The 5xx e2e test asserts this.
