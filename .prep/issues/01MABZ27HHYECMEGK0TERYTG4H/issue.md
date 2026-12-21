---
title: 'PWA: manifest, service worker, offline reads, share target'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MABZ1BW46E9GB9KXTYFV8GNX
  - 01MABZ23TXRT6AT5VKRKQ3HMBK
  - 01MABZWYW3V3STX5AE26DM95KB
  - 01MABZ24GCWWPQQN4QVS6XH7Y7
  - 01MABZ25TX0VEKT8SY00NWPKYA
  - 01MABZ25MF1DC6QMTB990VB9XR
priority: high
---

Installable PWA per the PWA decision, built on SvelteKit 3. Use SvelteKit 3's modules for this ($app/manifest if it exists for the web manifest, $service-worker / $app/service-worker for build, files and version, the version from $app/env or its kit 3 equivalent); verify every kit 3 API name in node_modules/@sveltejs/kit types rather than from memory, and fall back to a static manifest file only if kit 3 has no manifest module.

Platform: Android only for the installed app. iOS and desktop just use the site in the browser: no iOS install hint, no apple-touch-icon, no iOS-specific work.

Manifest (German): name, short_name, description, lang de, start_url, standalone, theme/background colors, 192/512 and maskable icons, viewport-fit=cover with safe-area insets, Android share_target to /share.

Service worker (hand-rolled src/service-worker.ts), no offline writes:
- precache the build and static files (cache-first, versioned);
- stale-while-revalidate only for same-origin GET requests on an allowlist: /meals, /meals/[id], /plan, /requests and their __data.json, with normalized cache keys (drop x-sveltekit-invalidated and similar internal params; keep meaningful params like ?week=);
- store only 200, non-redirected responses;
- never cache /api/*, /share, /login, /logout, export downloads or anything else off the allowlist;
- when any revalidation returns 401 or is redirected to /login, delete all data caches;
- revalidate the current page when the window regains focus;
- offline navigation to an uncached route shows a German offline fallback page.
Logout sends Clear-Site-Data ("cache", "storage") and also posts a message to the service worker to clear data caches.

Today: cached pages may carry a stale 'today'; the layout re-derives today client-side from src/lib/date.ts after hydration and on focus.

Share: Android Web Share Target at /share (auth required, return-to after login, reads url and text, extracts the first http(s) URL) redirects to /meals/new?url=. The new-meal form also has a paste-URL button that reads a URL from the clipboard, so links can be added from any browser.

## Open questions
