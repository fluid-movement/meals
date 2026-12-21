---
title: Login with username instead of email
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
priority: high
---

## Requirement

Replace email with a username as the login identifier everywhere. The app is not deployed yet, so existing migrations are rewritten/regenerated (no additive-only constraint, no data migration); regenerate drizzle/ from scratch.

- Use Better Auth's username plugin (verify against installed version in node_modules, not memory). The user keeps the required unique `email` column that Better Auth's core schema needs only if the plugin/core cannot work without it; if email must stay in the schema, populate it with a synthetic non-deliverable value derived from the username (e.g. `<username>@users.invalid`) that the user never sees or enters. No email is shown, entered, validated or sent anywhere in UI, CLI, docs or tests.
- Username rules: lowercase-normalized, trimmed, 3-32 chars, letters/digits/underscore/dot/hyphen only; unique. Login is case-insensitive.
- Login page: username + password fields (German labels/errors, informal du), autocomplete="username", no email input type.
- CLI: `user create <username> [--name <display name>]`, `user reset-password <username>`, `user delete <username> --confirm`, `user link <username> --household <id>`, `user list` shows username and name. Update usage text, validation errors, README, docs/deploy.md, e2e seed/helpers, test fixtures, `.env.example` if relevant, and `pnpm auth:schema` output (regenerate auth.schema.ts; keep the household_id FK patch script working).
- Display name stays optional (defaults to the username). Anywhere the UI showed the email (header, more-menu, planner cook picker, requests, etc.) shows the display name or username.
- Keep sign-up disabled and the blocked Better Auth user-mutating endpoints (update-user, change-email, change-password, delete-user), including blocking changing username via the API; keep the household_id input:false test.
- Regenerate migrations cleanly (delete old drizzle/ migration files and journal, generate a fresh set); local ./data DBs must be recreated (document in README).

## Acceptance

1. [ ] Login works with username + password (case-insensitive username); the login form has no email field or wording; error messages are German
2. [ ] CLI user create/list/reset-password/delete/link take a username; creating a duplicate username (any case) or an invalid username fails with a clear error; tests cover create, duplicate, invalid, reset-password, delete, link
3. [ ] No user-facing or CLI-facing occurrence of "email"/"E-Mail" remains in src, README, docs, scripts or tests, except where unavoidable inside generated Better Auth schema/synthetic column (documented in a comment); the synthetic email is never displayed
4. [ ] Migrations are regenerated from scratch (single clean set), `pnpm auth:schema` still works and the household_id FK patch is intact; a fresh DB migrates and the app starts
5. [ ] Update-user/change-email/username-change via the Better Auth API is blocked (tested), sign-up stays disabled, household_id input:false test still passes
6. [ ] e2e (login/redirect guard and others) use the username and pass against the seeded temp DB; pnpm check, pnpm lint, pnpm test:unit --run pass

## Context

Existing: src/lib/server/auth.ts (createAuth), auth.cli.ts, src/lib/server/db/auth.schema.ts (generated), scripts/patch-auth-schema.js, src/cli/* (commands.ts, index.ts, open-db.ts), src/routes/login, hooks.server.ts, e2e/ helpers and global setup, README.md, docs/deploy.md, src/lib/i18n/de.ts. Follow the Auth decisions (prep knowledge find auth); the earlier decision allowed a username plugin ("Login identifier is email unless the implementer finds the username plugin trivially cheaper"); the user has now decided username. Grep -ri 'email' across src, e2e, docs, README, scripts to find every spot.

## Open questions
