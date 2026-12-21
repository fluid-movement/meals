---
type: decision
title: '`App.Locals` types come from Better Auth''s inferred session'
description: '`AuthSession = Auth[''$Infer''][''Session'']`, so `locals.user.household_id` is typed.'
date: "2026-12-21"
issue: 01MABZ23TXRT6AT5VKRKQ3HMBK
scope:
  - src/app.d.ts
  - src/lib/server/auth.ts
---


