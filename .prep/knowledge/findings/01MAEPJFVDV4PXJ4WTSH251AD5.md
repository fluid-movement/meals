---
type: finding
title: A server 500 from the hook is worded as "Keine Verbindung"
description: With only Postgres stopped (production build), the heart, the `/tags` rename and `/meals/new` showed `de.errors.network`, not `de.errors.server`.
date: "2026-12-22"
issue: 01MAEKBJVGVXGHCB57JWB2MNG3
---

From reading `@sveltejs/kit/src/runtime/app/forms/client.js` and `server/page/respond_with_error.js` (3.5.3): an error thrown in the server hook is answered with a bare `App.Error` JSON without `type`, the client throws it and builds `{ type: 'error', error }` with no `result.status`. The status is probably on `result.error.status`, which `actionErrorMessage` does not read (not verified at runtime). The request button and meal detail page use the same function, so they are affected too. This does not match the intent of the decision "Action errors are worded by status"; I did not change `action-errors.ts`, as that is beyond the brief.
