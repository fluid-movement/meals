---
type: finding
title: Long names also overflowed whole pages, not only the merge dialog
description: With a 72-character unbroken tag name at 375px, html scrolled sideways on /search (564px) and /meals/<id>/edit (601px) because of the tag chips.
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
---

The rename Select list was 558px wide. The short names in the e2e fixture never show this, so layout checks need long seeded names.
