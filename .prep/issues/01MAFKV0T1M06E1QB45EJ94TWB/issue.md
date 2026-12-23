---
title: Close the login question
kind: code
parent: 01MAFKTX12J2CPGXFQTHCWA4F7
depends_on:
  - 01MAFKV08DH47NWMY18X7WXQX8
  - 01MAFKV0H43KM173B7NXF0XEYP
tags:
  - svelte
---

After the user's check on the phone, typed text is safe in one way, not two.

- **If the login link signs in the installed app:** the forms for a new and an edited meal behave like every other form. With an expired session the page and everything typed stay, and the message offers the login.
- **If it does not:** the meal forms keep their draft for good. The login link opens in the same window everywhere, and the message says that text typed elsewhere is lost by signing in.
- In both cases a refused save, the duplicate hint and the prefill from a link work as before.

## Open questions
