Implementer: **opus**. The code is one file, but it is the protection against requests into the own network.

Read first: rows on the recipe page in section 6 of `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/proposal-r6.md`; findings F3, F6 and F7 in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/r0-D2.md`. Earlier probes to reuse: `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/r0-D2/probe-blocklist.spec.ts` and `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/r0-D2/probe-meta.spec.ts`.

Files: `src/lib/server/metadata.ts`, `src/lib/server/metadata.spec.ts`, `src/lib/server/metadata.fixtures/`.

**1. Addresses.** Replace the hand-written IPv4, IPv6 and raw-host parsing with Node's `net.BlockList` and `isIP`, applied to `url.hostname` after `new URL()` (which already turns decimal, octal, hex and short forms into dotted form) and to every resolved address. URLs with user info stay refused. An IPv4 address embedded in IPv6 is refused, also a public one.

**2. Nested pages.** `node-html-parser` is quadratic in the nesting depth and runs after the timeout: 100 KB takes seconds. Find `<script type="application/ld+json">`, `<meta>` and `<title>` with a linear search and give the HTML parser only those short pieces.

**3. Markup variants** (default, not confirmed by the user): a Recipe anywhere in nested objects, for example under `mainEntity`; a script type with charset or capitals; HTML comment or CDATA around the JSON, raw line breaks, a trailing semicolon; durations with year, month and week parts.

**4. Character set** (same default): pass the one from the header or the page's `<meta>` to `TextDecoder`; UTF-8 when it is missing or unknown.

**Must survive:** the pinned address, the check on every redirect, the port rule, the size cap after decompression, one timeout for the whole fetch, `src/lib/server/metadata-tags.ts`, the prefill in the new-meal form and `/share`.
