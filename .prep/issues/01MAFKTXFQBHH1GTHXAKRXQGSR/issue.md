---
title: 'Platform: no auth endpoint over HTTP, skipped migrations stop the start, a login can be repaired'
kind: code
parent: 01MAFKTX12J2CPGXFQTHCWA4F7
depends_on:
  - 01MAFKTX736E1HVDQFWP79XNHD
priority: high
---

The platform's safety nets catch what they miss today.

- No address under `/api/auth` is reachable over HTTP. Login and logout work as before, with the same limit on attempts. Nothing over HTTP can create or change users.
- The app refuses to start when a migration was skipped, and says which one and what to do. Today it starts, reports healthy and fails later.
- It is written down which migrations are safe while the previous release still runs.
- `reset-password` repairs a user whose login is missing. Today it reports success and the login still fails.
- Other sites cannot frame the app. The log is no longer full of 404s.
- A restart of Postgres does not end the app, and people who use the app stay signed in: both are protected by tests.

## Open questions
