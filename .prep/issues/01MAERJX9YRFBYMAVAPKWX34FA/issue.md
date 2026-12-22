---
title: 'Decide: tags on the meal page, unsaved-form warning, shared title, offline logout, names in the backup'
kind: decision
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
tags:
  - svelte
---

Decisions for the user, from the integration audit (01MACH4NXCETDM2QMG1ZQTGHKJ, Low 12 and 13). None is a bug; each can be answered on its own. Not ready for implementation: after the answers, record them with `prep decide` and create code issues for what is wanted.

**1. Show a meal's tags on its page?** Today they are visible only in the edit form.
- A. Yes, as small badges below the times (recommended: small change, useful when deciding what to cook).
- B. No.

**2. Warn when leaving a half-filled meal form?** Today navigating away discards the input without asking.
- A. Ask "Verwerfen?" in a dialog, only if something was changed (recommended: typing a recipe on a phone and losing it to one tap is annoying).
- B. Keep a draft silently and offer it next time. More logic, and old drafts can surprise.
- C. Leave it.

**3. Use a shared title without a link?** Sharing plain text to the app on Android ("Omas Kuchen") opens an empty form.
- A. Prefill the name from the shared title when there is one (recommended: small change).
- B. Leave it; only links are used.

**4. Logout while offline?** Today it ends on the browser's own error page.
- A. Show "Abmelden geht nur mit Verbindung" and stay on the page (recommended: honest, because the session can only be ended on the server).
- B. Clear the cached data on the device anyway and show the offline page. The session on the server stays valid.
- C. Leave it.

**5. Put names into the "Komplettes Backup"?** It does not contain who cooks or who made a wish; after a restore wishes show "von jemandem". The hint text is corrected in a separate ready issue.
- A. Leave it out (recommended: restores are rare, real backups run on the database, and names may not exist in the target household).
- B. Export usernames and match them on restore. This changes the file format and the decision 01MAC1VAKEFZEBC54NQS4NW6VX.

The question about two people editing the same meal at once stays in its own issue, 01MAEK3D7MXV2FGYZWXNXZWBRS.

## Open questions

- Which option for each of the five points?
