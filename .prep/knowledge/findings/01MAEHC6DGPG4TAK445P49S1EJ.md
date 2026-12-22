---
type: finding
title: The shared e2e login helper expected `/`
description: '`e2e/sw.ts` asserted `toHaveURL(''/'')` after login, which made 6 specs fail until it was changed to `/plan`.'
date: "2026-12-22"
issue: 01MACFTTVEK8NREWNKBWVCKG20
---

The brief only named the auth and smoke specs.
