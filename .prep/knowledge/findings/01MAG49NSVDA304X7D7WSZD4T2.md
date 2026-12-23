---
type: finding
title: A textarea posts line breaks as CRLF, `maxlength` counts them as one character
description: So a meal note or planned note close to 20,000 characters with line breaks can pass the browser and be refused by the server (with a message, nothing cut).
date: "2026-12-23"
issue: 01MAFKTYJRBAZW401FW1W1WT2P
---

This was already so for meal notes. Not changed, because normalizing line breaks would change what is stored.
