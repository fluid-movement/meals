---
type: finding
title: The AWS SDK sends a Buffer body as a plain PUT that S3-compatible servers accept
description: With the fake S3 server, the received body gunzipped directly into a valid DB, with no aws-chunked framing.
date: "2026-12-21"
issue: 01MABZ27XSV771XEYMZAGRXFBW
---

Seen in the local Docker trial above.
