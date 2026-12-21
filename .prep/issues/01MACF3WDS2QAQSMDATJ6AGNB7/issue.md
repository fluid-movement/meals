---
title: Large corner radius makes card content look squished top-left
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
tags:
  - ui
---

## Report (filed, not yet refined)

The large corner radius on cards (seen on the planner day cards at /plan, mobile width, dark theme) makes the content look squished into the top-left corner: the card content has too little inner padding relative to the big radius, so text sits close to the rounded top-left curve and the card looks lopsided (content hugs the top-left, more empty space bottom/right). Same effect on the "Heute" highlighted card and the other day cards (Mo/Di/Mi). Looks bad.

Expected: padding/radius balanced so text is visually centered inside the curve (e.g. padding scaled to the radius, or a smaller radius on large cards), consistently across all card-like surfaces (planner day cards, meal cards, dashboard tiles, sheets). Check the theme radius variable in src/routes/layout.css and the shadcn Card component usage.

Not refined or implemented yet; needs a decision on the target radius/padding before work.

## Open questions
