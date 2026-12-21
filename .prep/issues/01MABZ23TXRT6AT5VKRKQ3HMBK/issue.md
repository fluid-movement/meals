---
title: Login, sessions and route protection
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MABZ1BW46E9GB9KXTYFV8GNX
  - 01MABZWYW3V3STX5AE26DM95KB
priority: high
---

Configure Better Auth (through the scaffold's createAuth(db, opts) factory) per the auth decision: users and the household are managed only via the CLI, so no in-app path may create or change users. Sign-up disabled, 30-day sliding sessions (expiresIn 30d, updateAge 1d), email + password login.

Route guard in hooks.server.ts: every route except /login, /healthz, the allowed Better Auth endpoints and PWA static assets (manifest, service worker, icons) redirects to /login with a return-to parameter. The return-to value is accepted only if it is a same-origin relative path starting with exactly one '/' (reject '//evil.com', '/\evil.com', absolute URLs, anything else falls back to '/'). Put this in a pure, unit-tested function.

Login: a mobile-first /login page (shadcn-svelte, German). The login submission must go through Better Auth's HTTP handler (auth.handler with a Request built from the incoming one, or the client posting to /api/auth/sign-in/email) so Better Auth's rate limiter actually applies; calling auth.api.signInEmail directly bypasses it and is not allowed. rateLimit.enabled is set to true explicitly (it is off outside production by default) with a strict rule for /sign-in/email (e.g. 5 attempts per 60 s per IP). The client IP is read from the proxy header that Traefik/Coolify sets and the client cannot spoof (x-real-ip; configure advanced.ipAddress.ipAddressHeaders). E2E runs with a relaxed limit via an env option.

Locked-down endpoints: disable Better Auth's sign-up, update-user, change-password, change-email, delete-user, set/reset/request-password-reset and any other user-mutating endpoint (disabledPaths), and additionally reject in the hook every /api/auth/* path that is not on an explicit allowlist (sign-in/email, sign-out, get-session). household_id cannot be changed through any endpoint.

Logout: POST /logout (form action or +server.ts) signs out through Better Auth, deletes the session and redirects to /login; the shell's Mehr menu entry posts to it. (The PWA issue later adds Clear-Site-Data to this response.)

Hardening: handleError in hooks.server.ts logs status, route id, message and stack but never request bodies, form data, cookies or passwords, and returns a generic German message. Enable SvelteKit's CSP (kit.csp, mode auto) with default-src 'self', img-src 'self' https: data: (meal images are external https URLs), connect-src 'self'. Never use {@html} on user content (state it in AGENTS.md if not already there).

E2E: seed the login user in Playwright global setup through createAuth (the scaffold only seeds the schema). Remove the demo better-auth routes if still present.

## Open questions
