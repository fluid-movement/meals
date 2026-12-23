---
type: decision
title: A push to main deploys to production; Coolify healthcheck stays off
description: Since 2026-12-23 a webhook deploys every push to main. Push only a tip that passed the full suite, and ask the user first.
date: "2026-12-23"
scope:
  - docs/deploy.md
  - Dockerfile
---

The user set up the app in Coolify on 2026-12-23 with a webhook, so every push to `main` goes live.

- Push only when the full suite passed on exactly the tip of `main`, and ask the user before the push.
- The repository is public, `.prep` included; the user is fine with that.
- Coolify's own healthcheck stays off: it needs curl or wget in the container, the slim image has neither, and the first deployment was rolled back because of it. The image's `HEALTHCHECK` on `/healthz` does the job.
- The user's Coolify access for agents is read-only; the user changes settings.
