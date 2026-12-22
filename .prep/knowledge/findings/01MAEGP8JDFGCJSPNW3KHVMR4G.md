---
type: finding
title: Why the previous comparison missed the split
description: The earlier round had already added the wrap class to the chips, so the "before" screenshots showed the split too.
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
---

Comparing screenshots only finds changes; the new check looks for words rendered on more than one line. Before the fix it reported "Kochprojekt" on /meals/new and meal edit at both widths, and nothing else.
