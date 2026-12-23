---
type: decision
title: An expired session stays on the page and offers a login link
description: Page and typed text stay, and the login opens separately (user, 2026-12-22, O4). The meal forms keep their draft until the user has checked the link on the phone.
date: "2026-12-22"
issue: 01MAFKTYA266S2HBN9N63EZ79H
scope:
  - src/lib/submit-form.ts
  - src/lib/sw/**
  - src/lib/meal-draft.ts
---

The user, 2026-12-22 (O4): "Stay on the page". The page and everything typed stay, and a message offers a login link that opens separately.

It depends on the installed Android app sharing its login with that link. No agent can test this, so the meal forms keep their redirect and draft until the user has checked it; the last issue of this work then takes one of two written branches.
