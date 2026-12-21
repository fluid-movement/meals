---
type: decision
title: Contrast token values
description: '- **Light borders:** `--border` is oklch(0.63 0.06 60), about 3.3:1; `--input` and `--sidebar-border` are oklch(0.6 0.07 60), about 3.8:1.'
date: "2026-12-21"
issue: 01MACF3WDS2QAQSMDATJ6AGNB7
scope:
  - src/routes/layout.css
  - src/lib/components/ui/{button
  - input
  - textarea}
---

- **Primary hover:** a new `--primary-hover` token (light oklch(0.48 0.19 29), dark oklch(0.8 0.15 35)), used as `hover:bg-primary-hover`.
- **Dark destructive:** `--destructive` is oklch(0.78 0.14 22). The destructive Button variant uses /10 and hover /15 in light, and /15 and hover /20 in dark, so text on every tint stays at least 4.5:1.
- **Dark input:** `--input` is now 40% white, so field borders show in dark.
- **Darker borders and fields:** because borders are darker, the outline Button, Input and Textarea no longer fill with `bg-input/30` in light (it would tint them brown). Like stock shadcn, they use `bg-background`/`bg-transparent`, with `dark:bg-input/30`.
- **Empty-slot marker:** now plain `text-muted-foreground`.
