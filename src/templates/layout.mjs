import { html, raw } from "../../tools/lib/html.mjs";
import { icon, wordmark, tear } from "./parts.mjs";

/** page: { path, title, description, book?, band, main, scripts?, image?, data?, type?, robots?, bodyClass? } */
export function layout(S, page) {
  const { config } = S, full = page.path === "/" ? page.title : `${page.title} | ${config.name}`;
  const image = page.image || S.asset("img/share.jpg");
  const nav = [["Library", "/library/"], ["Help", "/help/"]];
  const data = page.data ? JSON.stringify({ "@context": "https://schema.org", "@graph": page.data }).replace(/</g, "\\u003c") : "";
  return html`<!doctype html>
<html lang="${config.language}"${page.book ? raw(` data-book="${page.book.code}"`) : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${raw(S.csp)}">
<title>${full}</title>
<meta name="description" content="${page.description}">
${page.robots ? html`<meta name="robots" content="${page.robots}">` : html`<link rel="canonical" href="${S.abs(page.path)}">`}
<meta name="copyright" content="© ${S.year} ${config.publisher}. All rights reserved.">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="${page.book?.theme.deep || "#11323E"}">
<meta property="og:site_name" content="${config.name}">
<meta property="og:type" content="${page.type || "website"}">
<meta property="og:title" content="${page.title}">
<meta property="og:description" content="${page.description}">
<meta property="og:url" content="${S.abs(page.path)}">
<meta property="og:locale" content="${config.locale}">
<meta property="og:image" content="${S.origin}${image}">
<meta name="twitter:card" content="summary_large_image">
${page.ref ? html`<meta name="insight:page" content="${page.ref}">` : ""}
<link rel="preload" href="${S.asset("text-400.woff2")}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${S.asset("display-800.woff2")}" as="font" type="font/woff2" crossorigin>
${raw(S.themeScript)}
${raw(S.styleTag)}
<link rel="icon" href="${S.u("/favicon.svg")}" type="image/svg+xml">
<link rel="icon" href="${S.u("/icon-192.png")}" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="${S.u("/apple-touch-icon.png")}">
<link rel="manifest" href="${S.u("/manifest.webmanifest")}">
${data ? raw(`<script type="application/ld+json">${data}</script>`) : ""}
</head>
<body class="${page.bodyClass || ""}" data-base="${S.base}">
<a class="skip" href="#main">Skip to the content</a>
<header class="band">
  <div class="bar wrap">
    <a class="home" href="${S.u("/")}">${wordmark()}</a>
    <nav aria-label="Main">${nav.map(([t, p]) => html`<a href="${S.u(p)}"${page.path === p ? raw(' aria-current="page"') : ""}>${t === "Library" ? icon.search : ""}<span>${t}</span></a>`)}
      <button type="button" class="ibtn" data-theme-toggle hidden aria-label="Change between light and dark">${icon.theme}</button></nav>
  </div>
  ${page.band}
  ${tear()}
</header>
<main id="main" tabindex="-1">${page.main}</main>
<footer class="foot">
  ${tear()}
  <div class="wrap foot-grid">
    <div class="foot-brand">${wordmark()}<p>${config.tagline}.</p></div>
    <nav aria-label="Books"><h2>Books</h2><ul>${S.books.map((b) => html`<li><a href="${S.u(b.path)}">${b.title}</a> <span>${b.level}</span></li>`)}</ul></nav>
    <nav aria-label="This website"><h2>This website</h2><ul>
      <li><a href="${S.u("/library/")}">All videos and search</a></li>
      <li><a href="${S.u("/help/")}">How to use it</a></li>
      <li><a href="${S.u("/about/")}">About, credits and privacy</a></li>
      <li><a href="${S.u("/copyright/")}">Copyright notice</a></li>
      <li><a href="${config.youtubeChannel}" rel="noopener">${config.youtubeChannelName} on YouTube</a></li></ul></nav>
    <p class="rights"><b>© ${S.year} ${config.publisher}. All rights reserved.</b> No part of this website or its films may be copied, downloaded, recorded, translated, adapted, uploaded again or sold, in any form, without written permission from ${config.publisher}. <a href="${S.u("/copyright/")}">Read the copyright notice</a></p>
  </div>
</footer>
<div class="toast" role="status" aria-live="polite"></div>
<script src="${S.asset("core.js")}" defer></script>
${(page.scripts || []).map((f) => html`<script src="${S.asset(f)}" defer></script>\n`)}
</body>
</html>
`;
}
