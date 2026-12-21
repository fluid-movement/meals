---
type: finding
title: 'MINOR: requests date format uses the viewer''s zone'
description: 'src/routes/requests/+page.svelte:17: `Intl.DateTimeFormat(''de-DE'', { dateStyle: ''medium'' })` has no `timeZone`.'
date: "2026-12-21"
issue: 01MACF4H3V5G146HCSZTHZZY3N
---

With a UTC server and a client in another zone near midnight the SSR text differs from the client text. I tested Pacific/Kiritimati against Europe/Berlin: SSR said 21.12.2026, the hydrated DOM said 22.12.2026, with no console warning. Low impact; add an explicit `timeZone` if consistency matters.
