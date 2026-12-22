**Footprint (parallel worktrees, stay inside it):** `src/routes/meals/new/+page.svelte`, `src/routes/meals/[id]/+page.svelte`, `src/routes/meals/[id]/edit/+page.svelte`, `src/lib/components/meals/tag-picker.svelte`, `src/lib/components/meals/meal-fields.svelte` (only if needed), `src/lib/action-errors.ts`, `src/lib/undo-toast.ts`, `src/hooks.client.ts` (new, if used), `src/app.d.ts`, a new draft helper in `src/lib/`, `src/lib/components/action-errors.svelte.spec.ts`, new specs next to the code, `e2e/auth.e2e.ts`.
Do NOT edit `src/lib/i18n/de.ts` or `README.md` (owned by the planner/import/wording issue); no new strings are needed. Also not `request-button.svelte` or its spec, `settings/data`, `tags`, search or surprise pages.

**Expired session**
- With enhance the guard's redirect arrives as `{ type: 'redirect', location: '/login?redirectTo=…' }`; a followed HTTP redirect gives an absolute URL. Resolve against the page origin and compare the pathname with `/login`. One shared helper for all three pages.
- The duplicate warning's "Lieber das wiederherstellen" button on `/meals/new` posts to another meal's `?/restore`: no success toast there either, and `redirectTo` then points at that meal, not at the form.
- Draft: sessionStorage (tab only, removed by logout's Clear-Site-Data), written only on a login redirect, keyed by the form's path and query so `/meals/new?url=…` or another meal never gets it, removed when restored. Storage errors must not break the submit.
- Login navigates on the client, but the user may also reload: do not read sessionStorage during SSR or hydration. `MealFields` and `TagPicker` seed their state once and are re-keyed on `form` (decision 01MAD45761QB85GC1MSMMFJ5TT), so a restored draft needs its own re-key. A restored draft must not trigger the link prefill to overwrite fields (it only fills empty ones).

**Typed tag**
- `enhance` reads `new FormData(form)` synchronously in the submit event, so a state change that renders a hidden input can come too late. The form's `formdata` event is one way that works. Tags travel as JSON in `tag` fields (`readPickedTags`).

**Error text (read in the installed SvelteKit source, `runtime/app/forms/client.js` and `runtime/client/client.js`)**
- An error thrown in the server hook (session lookup without a database) is answered with a bare `App.Error` JSON. The client then builds `{ type: 'error', error: { status, message } }` without `result.status`.
- Trap: a real network failure ALSO has `error.status === 500` (the client's fallback `{ status: 500, message: 'Internal Error' }`), so reading `error.status` alone turns "no connection" into "server error". One robust way: a client `handleError` that marks `kind === 'unknown'` errors with an extra `App.Error` property and leaves status and message alone, so the error page is unaffected.
- The current specs use `{ type: 'error', error: {} }` for a network failure, which is not the real shape. `request-button.svelte.spec.ts` belongs to another issue and must keep passing unchanged: an error with no status anywhere stays a network error.
- `undo-toast.ts` uses `deserialize` directly; the bare JSON has no `type`, so no branch matches.
- Keep decision 01MAEJSXPERJJQ635Z91J5AX44 (worded by status, 404 means the meal is gone).

Route: opus. Checkers use their own throwaway Postgres container for the outage, never the shared compose database.
