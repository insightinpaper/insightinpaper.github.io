// Small pieces shared by every page.
import { html, raw } from "../../tools/lib/html.mjs";
import { clock } from "../../tools/lib/content.mjs";

const svg = (d, extra = "") => raw(`<svg class="i" viewBox="0 0 24 24" aria-hidden="true" ${extra}>${d}</svg>`);
export const icon = {
  search: svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>'),
  theme: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>'),
  play: svg('<path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke-linejoin="round"/>'),
  share: svg('<path d="M12 15V4m0 0L8 8m4-4 4 4M5 13v6h14v-6"/>'),
  link: svg('<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  out: svg('<path d="M9 5H5v14h14v-4M13 5h6v6m0-6-9 9"/>'),
  check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  prev: svg('<path d="M19 12H5m0 0 6-6m-6 6 6 6"/>'),
  next: svg('<path d="M5 12h14m0 0-6-6m6 6-6 6"/>'),
  plus: svg('<path d="M12 6v12M6 12h12"/>'),
};

let WORDMARK = "";
export const setWordmark = (d) => { WORDMARK = d; };
// The lettering of the book covers. The dot of the "i" is the gold dot of the series.
export const wordmark = () => raw(`<svg class="wordmark" viewBox="60 14 3080 946" role="img" aria-label="Insight"><path d="${WORDMARK}"/><circle class="dot" cx="1494" cy="122" r="106"/></svg>`);

// A torn paper edge, drawn once and reused.
const torn = (() => {
  let s = 7, x = 0, y = 9, d = "M0 0H1200V9"; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const p = []; while (x < 1200) { p.push([x, y]); x += 5 + r() * 15; y = Math.max(3, Math.min(19, y + (r() - .5) * 8.5)); }
  for (const [a, b] of p.reverse()) d += `L${a.toFixed(0)} ${b.toFixed(1)}`;
  return d + "Z";
})();
export const tear = () => raw(`<svg class="tear" viewBox="0 0 1200 20" preserveAspectRatio="none" aria-hidden="true"><path d="${torn}"/></svg>`);

export const picture = (S, L, { sizes, eager = false, alt = "", cls = "" }) => {
  const f = (w) => S.asset(`img/${L.book.code}/${L.slug}-${w}.webp`);
  return html`<img class="${cls}" src="${f(640)}" srcset="${f(320)} 320w, ${f(640)} 640w, ${f(1120)} 1120w" sizes="${sizes}" width="1280" height="720" alt="${alt}" ${raw(eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"')}>`;
};
export const cover = (S, b, { eager = false, sizes = "120px" } = {}) =>
  html`<img class="cover" src="${S.asset(`img/${b.code}/cover-240.webp`)}" srcset="${S.asset(`img/${b.code}/cover-240.webp`)} 240w, ${S.asset(`img/${b.code}/cover-480.webp`)} 480w" sizes="${sizes}" width="${b.coverSize[0]}" height="${b.coverSize[1]}" alt="Cover of ${b.series}: ${b.title}" ${raw(eager ? "" : 'loading="lazy" decoding="async"')}>`;

// The numbers of a chapter, hanging on the gold thread.
export const knots = (S, lessons, here = null) => html`<ol class="knots">${lessons.map((L) => html`
  <li><a class="knot${L.ready ? "" : " soon"}" href="${S.u(L.path)}" data-lesson="${L.id}"${L === here ? raw(' aria-current="page"') : ""}><b>${L.number}</b><span class="vh">${L.title}${L.ready ? "" : " (film coming soon, transcript ready)"}</span></a></li>`)}</ol>`;

export const lessonRow = (S, L, level = 3) => html`
  <li class="row" data-lesson="${L.id}">
    <span class="disc">${L.number}</span>
    <a class="row-link" href="${S.u(L.path)}">
      ${picture(S, L, { sizes: "(min-width:700px) 200px, 34vw", cls: "thumb" })}
      <span class="row-text"><${raw(`h${level}`)}>${L.title}</${raw(`h${level}`)}>
      <span class="meta">${L.ref} <i>·</i> ${clock(L.duration)}${L.ready ? "" : html` <i>·</i> <em>film coming soon</em>`}</span></span>
    </a>
  </li>`;

export const crumbs = (S, items) => html`<nav class="crumbs" aria-label="Breadcrumb"><ol>${items.map(([t, p], i) => html`<li>${p ? html`<a href="${S.u(p)}">${t}</a>` : html`<span aria-current="page">${t}</span>`}</li>`)}</ol></nav>`;
export const crumbData = (S, items) => ({ "@type": "BreadcrumbList", itemListElement: items.map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, ...(p ? { item: S.abs(p) } : {}) })) });
export { clock };
