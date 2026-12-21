---
type: decision
title: '`disabledPaths` covers every user/account/session-mutating endpoint'
description: '`DISABLED_AUTH_PATHS` lists the following.'
date: "2026-12-21"
issue: 01MABZ23TXRT6AT5VKRKQ3HMBK
scope:
  - src/lib/server/auth.ts
---

The names were checked against the `createAuthEndpoint` paths in better-auth 1.7.31.
- **User and password changes:** sign-up, update-user, change-password, change-email, delete-user (+ callback), set-password, the reset and request-reset routes, verify-password, send-verification-email, verify-email.
- **Social and account endpoints:** social sign-in and link/unlink, callback, access/refresh tokens, account-info, list-accounts.
- **Session management:** update-session, revoke-session(s), list-sessions.
