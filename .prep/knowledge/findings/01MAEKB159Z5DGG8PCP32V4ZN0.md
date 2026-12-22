---
type: finding
title: A server hook failure can be reproduced by dropping the database under a running build
description: With a logged-in session, the auth hook's session lookup fails and SvelteKit serves `src/error.html` with status 500.
date: "2026-12-22"
issue: 01MACFTVFNSF79V5M6J90Z48G9
---

Without a session cookie nothing is queried.
