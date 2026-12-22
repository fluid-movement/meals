---
type: finding
title: 'High 1: saving with an expired session says "Gericht gespeichert. Lecker!" but nothing is saved'
description: '- Repro: open `/meals/new`, type a name, delete the cookies (an expired session), tap Speichern.'
date: "2026-12-22"
issue: 01MACH4NXCETDM2QMG1ZQTGHKJ
---

You land on `/login` with the success toast. After signing in, the form is empty and the meal does not exist.
- The same happens on edit ("Änderungen gespeichert.", the notes were not saved) and on archive ("Gericht archiviert.").
- Cause: the forms in `src/routes/meals/new/+page.svelte`, `src/routes/meals/[id]/edit/+page.svelte` and `src/routes/meals/[id]/+page.svelte` treat every `redirect` result as success, including the auth guard's redirect to `/login`.
- Expired sessions should be rare (the early audit noted a 30-day sliding session), but `cli user reset-password` also ends them. The early audit reported the lost input; the false success message is new.
- Fix: check `result.location` before the success toast, and keep a draft of the input across the login.
