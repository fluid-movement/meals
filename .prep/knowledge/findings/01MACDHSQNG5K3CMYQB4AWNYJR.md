---
type: finding
title: docs/deploy.md still mentions "email" once, as a Coolify notification channel
description: Line 54 reads "enable a channel (email, Telegram, ...)".
date: "2026-12-21"
issue: 01MACD9DZQ4RYN45RHVZQSSWXG
---

It is about Coolify alerting, not login, so I left it. The rest of the email/E-Mail occurrences are Better Auth endpoint paths (`/sign-up/email`, `/change-email`, ...), the core `email` and `emailVerified` fields filled with the synthetic value, and comments explaining that value.
