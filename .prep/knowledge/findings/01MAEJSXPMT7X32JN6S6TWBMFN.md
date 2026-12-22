---
type: finding
title: A toast is a list item too
description: Sonner toasts are `li` elements.
date: "2026-12-22"
issue: 01MACFTT1TP04MNENQJD03RW25
---

A toast naming a meal matches `getByRole('listitem').filter({ hasText })`, which broke the golden path's "wish is gone" assertion; its row locator is now scoped to `main`.
