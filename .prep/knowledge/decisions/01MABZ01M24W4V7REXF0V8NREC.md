---
type: decision
title: 'Auth: custom sessions, no registration, CLI-managed users in one shared household'
description: 'Custom Lucia-style sessions: argon2id password hashes, random token stored SHA-256 hashed in a session table, httpOnly SameSite=Lax Secure cookie with 30-day sliding expiry, login rate limiting. Every route except /login and PWA static assets requires a session. No signup route. Two users created via a CLI in the deployed container (user create|list|reset-password|delete|link). Every data table carries household_id; linked users share one household and see the same data. Reset-password deletes that user''s sessions.'
date: "2026-12-21"
scope:
  - '**'
---


