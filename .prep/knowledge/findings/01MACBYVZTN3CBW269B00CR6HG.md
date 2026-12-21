---
type: finding
title: Heredoc file writes through Bash can hang in this environment
description: A Bash call that created the fixture files with `cat <<'EOF'` wrote all the files but never returned and had to be stopped.
date: "2026-12-21"
issue: 01MABZ25ACNAYZ5D69CQV65GP9
---

Use the Write tool for new files instead.
