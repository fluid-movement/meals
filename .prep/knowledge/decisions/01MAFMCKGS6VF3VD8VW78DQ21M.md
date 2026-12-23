---
type: decision
title: One refresh without worker messages; a new build waits for what would be lost
description: The refresh applies exactly the checked answer and never data of another build; typed text, a running save and an undo hold back a new build.
date: "2026-12-22"
issue: 01MAFKTYVTYBVSNNXNCBK0JT13
scope:
  - src/lib/sw/**
  - src/routes/+layout.svelte
supersedes:
  - 01MAD2F32BKA0HYRK289K7MX55
  - 01MACBBMZERQY25CCT1ZPGF3KQ
  - 01MAENTQYTWR2W268R5MFDM42J
  - 01MAENTQYXH6Z90NM4SFW86V1V
  - 01MAENTQZ1JWEMYJ59BDTJBKKQ
  - 01MAENTQYZKHZSZPR6C551J99R
  - 01MAD2F32J2C5J9A5E33V08AT0
---

Six message types kept the banner in step with the worker, and each fix added a rule.

- App and worker exchange no messages. `data-stale` on the saved page and one flag in the app drive the banner.
- One refresh: after a change, on focus, on `online`, when a saved page opens, and when an undo toast ends. It asks once and applies exactly the answer it checked. The newest one wins.
- Data of another build is never applied. The page loads in full unless something is typed, a save runs or an undo is on offer. A tap has its own, shorter condition.
- The glitches in the table at the end of 4.2 of the plan are accepted and get no guard.
- A thin progress bar shows a slow tap (default O17, not confirmed by the user).
