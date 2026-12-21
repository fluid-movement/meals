---
type: decision
title: 'Auth: Better Auth (from scaffold) with sign-up disabled, CLI-managed users, one shared household'
description: 'Use the Better Auth already in src/lib/server/auth.ts with the drizzle adapter: emailAndPassword enabled with disableSignUp, no registration UI or endpoint. Sessions last 30 days sliding (expiresIn 30d, updateAge about 1d) because the installed iOS PWA keeps separate storage; use Better Auth''s built-in rate limiting on sign-in. hooks.server.ts keeps populating event.locals.user/session and redirects every route except /login, the Better Auth API and PWA static assets (manifest, service worker, icons) to /login with a return-to. Users are created in the deployed container by a CLI (user create|list|reset-password|delete|link) that uses Better Auth''s server-side context (internal adapter and password hasher) since public sign-up is off. Users get a household_id (additional field); every data table carries household_id; linked users share one household. Reset-password deletes that user''s sessions. Login identifier is email unless the implementer finds the username plugin trivially cheaper.'
date: "2026-12-21"
scope:
  - '**'
supersedes:
  - 01MABZ01M24W4V7REXF0V8NREC
---


