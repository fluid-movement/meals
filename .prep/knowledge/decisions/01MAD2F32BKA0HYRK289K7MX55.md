---
type: decision
title: The stale banner uses messages plus a CACHE_STATUS query for page loads
description: '- **Data requests:** when one is answered from the cache, the worker posts `SERVED_FROM_CACHE` to `event.clientId`.'
date: "2026-12-21"
issue: 01MACG9D04V2JTPGGG3CYZBDMA
scope:
  - src/lib/sw/messages.ts
  - src/lib/sw/client.ts
  - src/service-worker/index.ts
  - src/routes/+layout.svelte
---

When one is answered by the network, it posts `SERVED_FROM_NETWORK`, which clears the banner, as does `REVALIDATED updated:true`.
- **Page loads:** a document served from the cache cannot rely on a posted message. The client's message queue starts at DOMContentLoaded, before the layout's listener exists, so the message is lost. The worker therefore remembers `resultingClientId` in `staleClients`, and `watchCacheStatus` sends `CACHE_STATUS` once on mount. The worker replies `SERVED_FROM_CACHE` if the id is in the set. The set lives in worker memory, which is enough for the seconds between the navigation and the mount.
- **Late response:** after the HTML timeout fallback, the late response is stored and `REVALIDATED updated:true` goes to the page only if `response.ok`. The existing `watchFocus` listener then runs `invalidateAll`.
