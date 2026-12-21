---
title: Remove all emojis from the UI
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
---

## Requirement

Remove all emojis from the app UI. Playful stays (palette, rounded shapes, friendly German microcopy) but emojis do not: user decision, they look bad.

- Remove emojis from every user-visible string: src/lib/i18n/de.ts, components, routes, empty states, buttons (e.g. slot labels like "+ 🥗 Mittagessen"/"+ 🍝 Abendessen" on /plan), toasts, headings, nav, dashboard, suggestions ("Surprise us"), PWA manifest name/description, page titles, meta tags, og/share text, offline fallback page, the skills/meal-import example files and any seed/e2e text that renders emojis. Do not leave doubled spaces or dangling separators where an emoji was removed.
- Keep wording friendly and playful. User decision: use lucide icons where pertinent (lucide-svelte / the icon set already used by shadcn-svelte; check what is installed), but no emojis. Where an emoji carried meaning (meal slot type such as breakfast/lunch/dinner/snack, nav items, empty states, suggestions/"Surprise us", dashboard tiles, status badges), replace it with a fitting lucide icon with sensible size, color from theme variables, aria-hidden when decorative and an accessible label when it is the only content. Where it was purely decorative, drop it, without substituting an icon: icons only where they add meaning or aid scanning. Keep icon usage consistent (same icon for the same concept everywhere, one size scale).
- User-entered data (meal names, notes, tags) may contain emojis and must be left alone; do not strip emojis from stored or imported data.
- Tests: add a small guard test (server project) that scans src (excluding .spec files and user-data fixtures) for emoji codepoints (\p{Extended_Pictographic} and variation selectors) and fails with file:line, so they cannot creep back. Update any tests/e2e that asserted emoji text.
- Update AGENTS.md Design section: it currently says "food emoji or illustrations are welcome"; change it to say no emojis in the UI (illustrations and the icon set are fine). Record the decision.

## Open questions
