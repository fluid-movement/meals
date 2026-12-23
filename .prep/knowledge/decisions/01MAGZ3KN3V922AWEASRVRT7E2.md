---
type: decision
title: The focus after a refused save lives in one small helper
description: Both meal forms call `focusInvalid(form)`.
date: "2026-12-23"
issue: 01MAFKV08DH47NWMY18X7WXQX8
scope:
  - src/lib/focus-invalid.ts
  - src/routes/meals/**
---

It centres the field before focusing it, so the fixed bottom navigation cannot cover it. For a radio group it focuses the current item.
