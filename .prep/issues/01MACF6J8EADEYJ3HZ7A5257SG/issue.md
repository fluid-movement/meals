---
title: Remove all emojis from the UI
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
---

## Requirement

Remove all emojis from the app UI. Playful stays (palette, rounded shapes, friendly German microcopy) but emojis do not: user decision, they look bad.

- Remove emojis from every user-visible string: src/lib/i18n/de.ts, components, routes, empty states, buttons (e.g. slot labels like "+ 🥗 Mittagessen"/"+ 🍝 Abendessen" on /plan), toasts, headings, nav, dashboard, suggestions ("Surprise us"), PWA manifest name/description, page titles, meta tags, og/share text, offline fallback page, the skills/meal-import example files and any seed/e2e text that renders emojis. Do not leave doubled spaces or dangling separators where an emoji was removed.
- Keep wording friendly and playful; where an emoji carried meaning (slot type, empty state), replace it with plain text, or where an icon is warranted use the project's existing icon set (lucide via shadcn-svelte), never a new emoji. Do not add decorative icons everywhere as a substitute: only where it was functional (e.g. nav).
- User-entered data (meal names, notes, tags) may contain emojis and must be left alone; do not strip emojis from stored or imported data.
- Tests: add a small guard test (server project) that scans src (excluding .spec files and user-data fixtures) for emoji codepoints (\p{Extended_Pictographic} and variation selectors) and fails with file:line, so they cannot creep back. Update any tests/e2e that asserted emoji text.
- Update AGENTS.md Design section: it currently says "food emoji or illustrations are welcome"; change it to say no emojis in the UI (illustrations and the icon set are fine). Record the decision.

## Open questions
