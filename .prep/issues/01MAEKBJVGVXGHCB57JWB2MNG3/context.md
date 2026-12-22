Depends on 01MAEK3D51Y4V0WK4FBMNTC7WH because both edit `src/routes/tags/+page.svelte`, and the checks need its outage fallback.

- Follow the decision "Action errors are worded by status" (01MAEJSXPERJJQ635Z91J5AX44). `actionErrorMessage` (`src/lib/action-errors.ts`) gives `de.errors.server` with a status, `de.errors.network` without one, `de.meals.notFound` for a 404. No new strings should be needed.
- `actionErrorMessage` says "Gericht" for a 404; in `/tags` and the planner an `error` result with 404 is not expected (they return `failure`), so keep their existing failure texts.
- Like button: a newer tap owns the display; only the latest response may reset `optimistic`.
- Set busy and submitting flags back on this path too; several handlers do it after `await update()`.
- Model for the component test: `src/lib/components/meals/request-button.svelte.spec.ts` (client project).
- No committed e2e (budget). The checker uses a throwaway script and its own throwaway Postgres container, never the shared compose database.
