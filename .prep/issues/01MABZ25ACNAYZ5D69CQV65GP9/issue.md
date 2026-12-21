---
title: URL metadata prefill when adding a meal
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MABZ24GCWWPQQN4QVS6XH7Y7
  - 01MABZ24RMC5VX40HXJB0CD22Y
---

When adding a meal, a pasted URL is fetched server-side to prefill the form: parse JSON-LD (arrays, @graph, Recipe types), then OpenGraph, then <title>. Prefill name, image and total time, and offer recipeCuisine/recipeCategory/keywords as suggested tags the user accepts explicitly (never auto-created; accepted ones resolve via resolveTag). Failure (timeout, blocked, non-HTML, parse error) must still allow saving the bare URL.

Images: og:image / JSON-LD image is stored as an external https URL in meal.image only. v1 never downloads images, so there is no image storage under DATA_DIR and nothing to back up for images. Non-https image URLs are dropped.

SSRF hardening (all in one module with table tests):
- only http/https URLs on ports 80 and 443;
- resolve the host, check every resolved address, then connect to the checked IP (undici Agent with a custom connect.lookup that returns only the vetted address), so DNS rebinding cannot swap the target;
- block loopback, private (10/8, 172.16/12, 192.168/16), link-local (169.254/16, fe80::/10), CGNAT 100.64/10, unique-local fc00::/7, 0.0.0.0/8, ::, multicast/reserved, and IPv4-mapped IPv6 (::ffff:a.b.c.d normalized to IPv4 before checking);
- reject decimal, octal and hex IPv4 literals (e.g. http://2130706433/, http://0177.0.0.1/);
- follow at most 5 redirects manually, re-validating every hop;
- require a text/html (or application/xhtml+xml) content type, cap the body at 2 MB and the whole fetch at 8 s; no cookies; realistic User-Agent.

## Open questions
