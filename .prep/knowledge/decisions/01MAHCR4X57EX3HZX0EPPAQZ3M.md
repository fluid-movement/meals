---
type: decision
title: Unused columns leave schema.ts one release before they are dropped
description: select() reads every column in schema.ts, so a column left there would still be read by the release before the drop. The generated migration has its DROP removed; a custom migration drops the column one release later.
date: "2026-12-23"
issue: 01MAHCQKFX0B31SRVTYZZ8KSTF
---


