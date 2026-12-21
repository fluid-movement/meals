---
type: finding
title: The smoke e2e test changed meaning
description: '`home page loads` would now land on `/login`.'
date: "2026-12-21"
issue: 01MABZ23TXRT6AT5VKRKQ3HMBK
---

I renamed it to "home page without a session shows the login page" and made it assert the `/login` URL. The login title is an `<h1>`, so the existing `h1` check still holds.
