---
type: decision
title: The client's today overrides the server's value after mount
description: Pages start with `locals.today` and switch to `today(<device zone>)` from `#lib/date.ts` on mount.
date: "2026-12-21"
issue: 01MABZ25TX0VEKT8SY00NWPKYA
scope:
  - src/lib/client-today.svelte.ts
---

The today highlight, the "Diese Woche" link and the "Heute" link then follow the device, including offline and after midnight. Week and day maths use `#lib/date.ts` and `#lib/plan-view.ts`, both client-safe.
