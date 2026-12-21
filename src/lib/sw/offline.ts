// The German offline fallback page the service worker shows for a navigation it cannot serve.
// Self-contained HTML (inline styles, no scripts): the app's CSS and JS may not be cached.
import { de } from '#lib/i18n/de.ts';

/** Pages that open read-only offline once visited. */
const CACHED_PAGES = [
	{ href: '/plan', label: de.nav.plan, emoji: '📅' },
	{ href: '/meals', label: de.nav.meals, emoji: '🍝' },
	{ href: '/requests', label: de.nav.wishes, emoji: '💌' }
];

export function offlineHtml(): string {
	const links = CACHED_PAGES.map(
		(page) => `<li><a href="${page.href}">${page.emoji} ${page.label}</a></li>`
	).join('');
	return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#fffaf0">
<title>${de.offline.title} · ${de.app.name}</title>
<style>
:root{color-scheme:light dark;--bg:#fffaf0;--fg:#3b2a20;--muted:#7a6656;--primary:#d2452f;--card:#fff}
@media (prefers-color-scheme:dark){:root{--bg:#1c1424;--fg:#f6ecdf;--muted:#bba9c4;--primary:#f08a5d;--card:#2a2033}}
*{box-sizing:border-box}
body{margin:0;min-height:100dvh;display:grid;place-items:center;background:var(--bg);color:var(--fg);font-family:system-ui,sans-serif;padding:max(1.5rem,env(safe-area-inset-top)) 1.5rem max(1.5rem,env(safe-area-inset-bottom))}
main{max-width:26rem;text-align:center}
.emoji{font-size:4rem;line-height:1}
h1{font-size:1.75rem;margin:.75rem 0 .5rem}
p{color:var(--muted);line-height:1.5}
ul{list-style:none;padding:0;margin:1rem 0;display:grid;gap:.5rem}
a{display:flex;align-items:center;justify-content:center;min-height:3rem;border-radius:999px;text-decoration:none;font-weight:600}
li a{background:var(--card);color:var(--fg);border:2px solid color-mix(in srgb,var(--primary) 30%,transparent)}
.retry{background:var(--primary);color:#fff;margin-top:1rem}
</style>
</head>
<body>
<main>
<div class="emoji" aria-hidden="true">🥨</div>
<h1>${de.offline.title}</h1>
<p>${de.offline.text}</p>
<p>${de.offline.hint}</p>
<ul>${links}</ul>
<a class="retry" href="">${de.offline.retry}</a>
</main>
</body>
</html>`;
}
