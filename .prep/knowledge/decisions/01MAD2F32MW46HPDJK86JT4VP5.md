---
type: decision
title: Banner text and placement
description: The text is `de.offline.stale`, the brief's example "Du bist offline – du siehst den zuletzt gespeicherten Stand.", also used in the slow-network case.
date: "2026-12-21"
issue: 01MACG9D04V2JTPGGG3CYZBDMA
scope:
  - src/routes/+layout.svelte
  - src/lib/i18n/de.ts
---

The banner is a sticky top bar with `role="status"`, styled with `bg-accent text-accent-foreground`, no emoji or icon, and safe-area padding on top. It is rendered above both the bare (login) layout and the app shell.
