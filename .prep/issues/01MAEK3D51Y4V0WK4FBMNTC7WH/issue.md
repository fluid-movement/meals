---
title: 'Service worker: server errors fall back to the cached page, focus refresh on all read pages'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
tags:
  - svelte
priority: high
---

Make the installed app robust against short server outages and refresh every read page on focus. Findings 2, 6 and part of 14 of the early integration audit (commit 825a7b2).

**1. A short outage replaces the open page with an error page although a cached copy exists.** Observed: on `/plan` with the service worker active, stop Postgres and focus the window: the plan becomes a 500 page. Causes: `revalidatePage` (`src/service-worker/index.ts`) reports `updated: true` for any response, so the page runs `invalidateAll()`; `networkFirst` (`src/lib/sw/network-first.ts`) treats a 5xx as success.

Expected: a **server failure** is treated like a network error. A server failure is
- any response with status 500-599 (the app's own 500 and a proxy's 502/503/504 during a redeploy), and
- a `__data.json` reply with status 200 in which any node has the exact shape `{"type":"error","error":{"status":500,"message":"..."}}` with a status of 500 or higher. The status is at `node.error.status`, not `node.status`. SvelteKit answers a failing `load` this way (`runtime/server/data/index.js`), so checking `response.ok` alone is not enough. Stopping the database does not show this case: then the session lookup fails first and the reply is a plain 500.

Extended freshness contract (decided; see the recorded decision):
- **Online and healthy:** unchanged, data and pages are always fresh.
- **Data requests and page loads of the cached pages:** on a network error or a server failure the cached copy is shown with the stale banner. The next successful answer removes the banner.
- **Nothing cached:** a page load answered with 502, 503 or 504 gets the worker's German offline page (a proxy's own page is bare English text), on cached and all other pages. Any other server response, including the app's own 500, is passed through unchanged.
- **Focus revalidation that fails:** the open page stays exactly as it is and the stale banner appears. No `invalidateAll()`.
- **4xx:** not a server failure. A 401 or a redirect to `/login` still clears the caches, a 404 is still shown. On focus revalidation a login redirect, a 401 and a 404 count as `updated: true`, so the page reloads its data and the user reaches the login page or the 404.
- **POST requests:** the worker keeps passing them through; it never caches or retries them.
- **Storing:** a data reply containing any error node, whatever its status, is never stored.

**Messages belong to a page.** Every message from the worker about a page (REVALIDATED, SERVED_FROM_CACHE, SERVED_FROM_NETWORK) carries that page's URL, and the app keeps the stale state per page URL and shows the banner for the current page only. Otherwise a late answer refreshes or marks the page the user has moved to (e.g. a form), and hovering a link (`data-sveltekit-preload-data="hover"`) removes the banner while the old page is still shown.

**2. The partner's changes do not appear on `/plan/[date]`, `/search`, `/tags` and `/stats` on focus.** `watchFocus` (`src/lib/sw/client.ts`) reloads only pages the worker caches. Expected: "refresh on focus" is a separate rule from "cached offline" and covers the cached pages plus these four. They do not become available offline. Pages with forms (`/meals/new`, `/meals/[id]/edit`, `/settings/data`), `/login` and `/surprise` are never refreshed on focus.

For pages the worker does not cache, and whenever no worker controls the page, the app first fetches the page's `__data.json` itself and calls `invalidateAll()` only if that is neither a network error nor a server failure; otherwise the open page stays and the banner appears. The banner must not stick: it also disappears after a later successful focus refresh, and after a successful navigation if the new page is not cached by the worker or no worker controls the page. If the user navigated away while the check was running, its result is ignored.

A refresh never loses input: an open dialog on `/tags`, typed search text and an open planner sheet on `/plan/[date]` keep what was typed. This includes the case where the partner renamed the very tag (or category) whose rename dialog is open: the input is `value={current.name}` today and would be overwritten. If the partner deleted that tag, the dialog may empty (accepted).

**3. Import after the session expired only says "Das hat nicht geklappt".** `send()` in `src/routes/settings/data/+page.svelte` follows the redirect to the login page and fails to parse it. Expected: if the response was redirected to `/login`, go to `/login` with a return to `/settings/data` (not to the import endpoint).

**4. README:** update the "Service worker and freshness" section to the contract above, including the focus refresh list, the note that a page which always fails with 500 keeps showing its old copy with the banner (the server log has the error), and the banner quote (its wording changes in the sibling issue; describe it without quoting "Du bist offline").

Out of scope: form submissions during an outage, which still end on the error page (follow-up issue 01MAEKBJVGVXGHCB57JWB2MNG3); a proxy's 404 during a redeploy (accepted, the window is small; add no heuristic); retry timers, polling or `online` listeners (the next focus is enough); `src/error.html` (in 01MACFTVFNSF79V5M6J90Z48G9), a draft that keeps a meal form across a login, caching more pages offline.

## Open questions
