---
type: finding
title: The metadata fixtures still contain picture tags on purpose
description: The HTML fixtures in `src/lib/server/metadata.fixtures` keep `og:image` and JSON-LD `image`, as real recipe pages have them.
date: "2026-12-23"
issue: 01MAHCQKFX0B31SRVTYZZ8KSTF
---

The exact comparisons in `metadata.spec.ts` show that none of it gets through. A grep for the bare word `image` therefore still finds them, besides Docker images and the auth table's own column.
