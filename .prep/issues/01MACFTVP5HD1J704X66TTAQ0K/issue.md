---
title: PWA install polish for iOS and toast safe area
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
tags:
  - ui
---

**L4.** `src/app.html` has no `apple-touch-icon` link and no `apple-mobile-web-app-*` meta, so an iPhone home-screen install uses a page screenshot as icon. `static/manifest.webmanifest` icons (192/512/maskable) are fine. Expected:
- Add a 180x180 `apple-touch-icon.png` (non-transparent background in the theme colour, derived from the existing app icon) and `<link rel="apple-touch-icon">`.
- Add `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style` (matching the theme, works with `viewport-fit=cover`) and `apple-mobile-web-app-title` (German short name, same as manifest `short_name`).

**L3.** The sonner Toaster at `top-center` (`src/routes/+layout.svelte:58`) has no offset tied to `env(safe-area-inset-top)`, so on notched phones toasts may sit under the status bar in standalone mode. Expected: set the Toaster offset/mobile offset to `max(1rem, env(safe-area-inset-top))` (via the sonner `offset`/`mobileOffset` props or a CSS variable in `layout.css`).

Mobile-first at 375px; no emojis.

## Open questions
