---
type: finding
title: The username plugin's create hook also validates and checks uniqueness on `internalAdapter.createUser`
description: In `better-auth/dist/plugins/username/index.mjs`, `databaseHooks.user.create.before` runs `validateUsername` (format and uniqueness) for any path other than `/sign-up/email` and `/update-user`, which includes CLI calls with no path.
date: "2026-12-21"
issue: 01MACD9DZQ4RYN45RHVZQSSWXG
---

It throws `APIError`s with English text. The CLI checks first, so users see the CLI's own messages.
