---
type: decision
title: The undo toast does not refresh the page after a server error
description: Refreshing while the server is failing could replace the page with the error page.
date: "2026-12-22"
issue: 01MAERJX26TA7GYZNZZ6MK2HYB
scope:
  - src/lib/undo-toast.ts
---

After a success, failure or redirect it still refreshes.
