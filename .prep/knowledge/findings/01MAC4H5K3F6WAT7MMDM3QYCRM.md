---
type: finding
title: deleteSessions(userId) in the brief does not exist
description: In better-auth 1.7.31, `internalAdapter.deleteSessions` takes an array of session tokens.
date: "2026-12-21"
issue: 01MABZ246D0NJ3M1V8D0S6S24R
---

The per-user variant is `deleteUserSessions(userId)`, which I verified in `better-auth/dist/db/internal-adapter.mjs`. `internalAdapter.deleteUser(userId)` also deletes the user's sessions and accounts.
