---
type: decision
title: Logout is a hidden form submitted from the menu item
description: The dropdown item calls `requestSubmit()` on a hidden `<form method="POST" action="/logout">`.
date: "2026-12-21"
issue: 01MABZWYW3V3STX5AE26DM95KB
scope:
  - src/lib/components/app/more-menu.svelte
---

Putting the form inside the portalled menu content would unmount it on close.
