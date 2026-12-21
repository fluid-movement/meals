---
type: decision
title: 'CSP: `style-src ''self'' ''unsafe-inline''` added; mode-watcher''s head script moved to `app.html` with a nonce'
description: '- **Directives:** `kit.csp` is `mode: ''auto''` with `default-src ''self''`, `img-src ''self'' https: data:` and `connect-src ''self''`.'
date: "2026-12-21"
issue: 01MABZ23TXRT6AT5VKRKQ3HMBK
scope:
  - vite.config.ts
  - src/app.html
  - src/routes/+layout.svelte
---

I also set `style-src 'self' 'unsafe-inline'`, because bits-ui, svelte-sonner and `app.html` use inline style attributes. With `unsafe-inline` present, SvelteKit adds no style nonce, so the source is not ignored.
- **mode-watcher:** it injects its pre-paint script with `{@html}`, which carries no nonce and would be blocked. `<ModeWatcher disableHeadScriptInjection />` turns that off, and a small equivalent script in `app.html` uses `nonce="%sveltekit.nonce%"`.
- **Verified:** an ad-hoc Playwright run (login, open the Mehr menu) logged no console messages, so no CSP violations. The served header was `default-src 'self'; connect-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'nonce-…'`.
- **Prerendering:** pages can't be prerendered while `app.html` contains `%sveltekit.nonce%`. No route prerenders today.
