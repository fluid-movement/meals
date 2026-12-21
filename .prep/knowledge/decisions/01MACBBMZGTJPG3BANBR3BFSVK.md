---
type: decision
title: Paste-URL button sits under the name field
description: It is only shown when `pasteUrl` is set, which only the new-meal form does.
date: "2026-12-21"
issue: 01MABZ27HHYECMEGK0TERYTG4H
scope:
  - src/lib/components/meals/meal-fields.svelte
---

It is not inside the collapsed details. It reads the clipboard, takes the first http(s) URL with `firstHttpUrl` from `src/lib/share.ts`, fills the first empty link row (or adds one), and opens the details. If clipboard access is denied or holds no URL, it shows a German toast.
