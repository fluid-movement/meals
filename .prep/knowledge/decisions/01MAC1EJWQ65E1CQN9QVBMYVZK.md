---
type: decision
title: 'Auth: Better Auth, users and household managed only via CLI'
description: 'Better Auth with sign-up disabled, one shared household. Users and the household are created, linked, password-reset and deleted only through the CLI. No in-app path exists to change user or household data: no sign-up, no change-password, no profile editing. household_id is a Better Auth additionalField with input:false so /api/auth/update-user cannot change it; test this. Disable or block the other Better Auth user-mutating endpoints (update-user, change-password, change-email, delete-user) rather than relying on field flags alone.'
date: "2026-12-21"
scope:
  - '**'
supersedes:
  - 01MABZB7H8AV0RYNXV06YEN4YG
---


