---
type: decision
title: Tested the SW both active and blocked, in dev and prod
description: 'Playwright context option `serviceWorkers: ''allow'' | ''block''` separates SW causes from app causes.'
date: "2026-12-21"
issue: 01MACF4H3V5G146HCSZTHZZY3N
scope:
  - src/service-worker/**
  - src/lib/sw/**
---

Every reproduction passed with the SW blocked and failed with it allowed, in both `vite dev` and `node build`.
