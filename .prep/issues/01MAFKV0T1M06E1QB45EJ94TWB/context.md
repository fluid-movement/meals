Implementer: **sonnet**. Both branches are written out.

**Do not start without the answer.** It is a decision on this issue ("works" or "does not work"), recorded after the user's check. If it is missing, stop and report that.

Read first: section 4.1 (table of results, "Meal forms") and step 11 of section 8 in `/Users/andre/coding/web/meal-inspo/.prep/local/design/foundation/proposal-r6.md`.

**Branch A, it works.** `src/routes/meals/new/+page.svelte` and `src/routes/meals/[id]/edit/+page.svelte` use `submitForm`; errors, duplicates and picked tags come through `onfailure`. The restore button of the duplicate hint gets its own small form next to the meal form (button with `form="…"`) with `submitForm({ success: de.meals.restored })`, because `success` is one fixed text per form. Delete `src/lib/meal-draft.ts` with its spec, its effects, the `{#key}` on the draft and the `tick()` before the prefill. The e2e test in `e2e/auth.e2e.ts` for the meal with an expired session changes: address and input stay, and the save works after signing in in another tab. This replaces decisions 01MAESAFDFJGDNTKT4TADCDVRT, 01MAESAFDMDYBDQG9ABGQP5TE1 and 01MAESAFDPQR693AJZEFNQZ27M; whoever keeps the records adds a decision that supersedes the three.

**Branch B, it does not.** The draft and the handler of the two meal forms stay for good, and the three decisions stay in force. In `src/lib/sw/client.svelte.ts` the login link opens in the same window, with the way back to the current page. The message in `src/lib/i18n/de.ts` says that text typed here is lost by signing in.

**Must survive in both:** the duplicate hint with the typed input, a typed but not yet added tag, the prefill from a link and from `/share`, the redirect to the meal after saving.

**AGENTS.md:** one line, which of the two holds.
