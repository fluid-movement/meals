---
type: decision
title: The website is set in `insertUrls` only
description: Form, import and restore all write links there, so none of them needs to know about websites.
date: "2026-12-23"
issue: 01MAHCQKPXZQ6R8JA98XMH4RSQ
scope:
  - src/lib/server/meals.ts
  - src/lib/server/websites.ts
---

`websiteIds` looks up all hosts of a meal at once and inserts the missing ones; it relies on the household's lock instead of handling a conflict. The rule is also in AGENTS.md.
