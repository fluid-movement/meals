---
type: finding
title: 'Low 12: the "Komplettes Backup" does not contain who cooks or who made a wish'
description: '- Repro: a planned item with "Ben kocht" is exported without a cook, and a request without its requester.'
date: "2026-12-22"
issue: 01MACH4NXCETDM2QMG1ZQTGHKJ
---

After a restore, wishes show "von jemandem". The page describes the backup as "Alles".
- The format has no users, so this may be intended; I found no decision about it. Fix: say so in the hint, or export usernames.
