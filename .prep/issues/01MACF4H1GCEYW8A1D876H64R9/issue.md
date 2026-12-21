---
title: 'Audit: UI/UX bugs and inconsistencies (native selects, radius/padding, i18n, a11y)'
kind: research
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
priority: high
---

## Requirement

Thorough read-only audit of the UI/UX of the whole app (mobile-first installed PWA, desktop must work too) to find bugs and inconsistencies. Do NOT change any code. Report findings only, each with file:line, what is wrong, why it matters, and a suggested fix, ranked by severity.

Known examples to start from (find all other instances too):
- Native `<select>` elements are still used in places (e.g. the tag category select) although shadcn-svelte has a Select component (see .agents/skills/shadcn-svelte and src/lib/components/ui). List every native select, and also every other native control that has a shadcn equivalent used in the project (checkbox, switch, radio, textarea, input, dialog/sheet/drawer, tabs, toggle, badge, button-like `<a>`/`<button>` with hand-rolled styles, confirm()/alert()/prompt() calls instead of dialogs, hand-rolled toasts).
- Card-like surfaces with a large corner radius and too little padding so content looks squished into the top-left corner (planner day cards on /plan). Audit radius vs padding across all cards, sheets, tiles.

Also check, across every route under src/routes: German text (all UI strings German and informal "du", strings in src/lib/i18n/de.ts, no hard-coded English or literals scattered in components, de-DE date/number formatting), tap target sizes (>= 44px on mobile), layout at 375px width and at desktop width (overflow, truncation, long names, empty states, loading and error states), form UX (labels, autocomplete/inputmode attributes, validation messages, disabled/pending states on submit, focus management after actions, Enter-to-submit), accessibility (labels for icon-only buttons, aria on custom widgets, focus rings, contrast in dark and light theme, prefers-reduced-motion), dark/light theme consistency (colors hard-coded instead of CSS variables), navigation consistency (back links, active nav state, safe-area insets in the PWA), and visual consistency (spacing scale, radius, shadows, icon set, emoji usage).

To look at the real UI you may build and run the app against a TEMP data dir only: use `mktemp -d` stored in a variable (check non-empty, absolute paths, no shell aliases), ALLOW_EMPTY_DB=1, a throwaway user created with the CLI (`pnpm cli`, with DATA_DIR pointing at the temp dir and a test BETTER_AUTH_SECRET in the environment), and Playwright screenshots at 375px and 1280px. Never touch the repo's real .env or ./data, never write outside the repo or the temp dir, stop every server you start.

## Report format
Findings grouped by area with a severity (high/medium/low) and a final prioritized list of suggested follow-up issues (title + one-line scope each).

## Open questions
