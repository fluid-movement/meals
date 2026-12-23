---
title: 'On your phone: does the login link also sign in the installed app?'
kind: manual
parent: 01MAFKTX12J2CPGXFQTHCWA4F7
depends_on:
  - 01MAFKTYVTYBVSNNXNCBK0JT13
---

For the user. Only you can check this, on your Android phone, after the issue on saved pages is deployed.

Question: does signing in through the link in the message "Deine Anmeldung ist abgelaufen" also sign in the installed app?

1. Open the installed app and open a planned meal. Type a note, but do not save yet.
2. End the login without closing the app: open the same address in the phone's browser, where you are signed in with the same account, and log out there. If the app stays signed in after that, ask for a password reset for your user on the server (`cli user reset-password <name>`): it ends all logins.
3. Save the note in the app. The message appears and the note is still there.
4. Tap "Anmelden", sign in, and go back to the app.
5. Save again.

**It works** if the note is saved in step 5. **It does not** if the message appears again.

## Open questions
