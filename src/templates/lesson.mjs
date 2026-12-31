import { html, raw, esc } from "../../tools/lib/html.mjs";
import { icon, picture, knots, crumbs, crumbData, clock } from "./parts.mjs";

const slugify = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const watch = (L) => `https://www.youtube.com/watch?v=${L.youtube}`;

// Links the first use of each vocabulary word in the transcript to its meaning.
function linker(words) {
  const todo = words.map((w) => {
    const plain = w.word.replace(/\s*\(.*\)/, "").replace(/\s*…\s*/g, " … ").trim();
    const e = plain.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['’]/g, "['’]"), stem = e.replace(/e$/, "");
    const one = !/\s/.test(plain);
    return { id: `w-${slugify(w.word)}`, re: new RegExp(`(?<![\\w-])(?:${!one ? e : w.type === "verb" ? `${e}(?:s|d|ed|es|ing)?|${stem}(?:ing|ed|ion|ions)` : `${e}(?:s|es)?`})(?![\\w-])`, "i"), done: false };
  });
  return (text) => {
    const hits = [];
    for (const w of todo) if (!w.done) { const m = text.match(w.re); if (m && !hits.some((h) => m.index < h.b && m.index + m[0].length > h.a)) { w.done = true; hits.push({ a: m.index, b: m.index + m[0].length, id: w.id }); } }
    let out = "", i = 0;
    for (const h of hits.sort((x, y) => x.a - y.a)) { out += esc(text.slice(i, h.a)) + `<a class="term" href="#${h.id}">${esc(text.slice(h.a, h.b))}</a>`; i = h.b; }
    return raw(out + esc(text.slice(i)));
  };
}

function player(S, L) {
  const pic = picture(S, L, { sizes: "(min-width:1000px) 520px, 100vw", eager: true });
  if (!L.ready) return html`<div class="player" id="player"><div class="screen waiting">${pic}</div>
    <p class="cue soon"><b>Film coming soon.</b> ${L.same?.ready ? html`You can hear the same words now in <a href="${S.u(L.same.path)}">${L.same.ref}</a>.` : html`The full transcript is ready below, so you can already read it and do ${L.tasks || "the tasks in your book"}.`}</p></div>`;
  return html`<div class="player" id="player" data-video="${L.youtube}" data-title="${L.title}">
    <div class="screen"><a class="load" href="${watch(L)}" rel="noopener" tabindex="-1" aria-hidden="true">${pic}</a></div>
    <div class="cue"><a class="load cue-btn" href="${watch(L)}" rel="noopener">${icon.play}<span>Open the film</span><time>${clock(L.duration)}</time></a><p data-hint hidden role="status"></p></div></div>`;
}

export function lessonPage(S, L) {
  const link = linker(L.words), b = L.book, c = L.chapter;
  const trail = [[b.title, b.path], [`Chapter ${c.number}: ${c.title}`, c.path]];
  const titled = L.parts.filter((p) => p.title && p.t !== null);
  const text = L.parts.flatMap((p) => p.paras.flatMap((q) => q.lines.map((x) => x.text))).join(" ");
  const talk = L.parts.some((p) => p.paras.some((q) => q.speaker));

  const band = html`<div class="wrap title">
    ${crumbs(S, trail)}
    <div class="headline"><span class="disc big">${L.number}</span><div><h1>${L.title}</h1>
    <p class="inbook"><b>${L.ref} in your book:</b> ${L.bookTitle}</p></div></div></div>`;

  const main = html`<article class="wrap lesson" data-lesson="${L.id}" data-ref="${L.ref}">
  <div class="stage">
    ${player(S, L)}
    <div class="tools" role="group" aria-label="Share this page">
      ${L.ready ? html`<a class="btn" href="${watch(L)}" rel="noopener">${icon.out}<span>YouTube</span></a>` : ""}
      <button type="button" class="btn" data-share hidden>${icon.share}<span>Share</span></button>
      <button type="button" class="btn" data-copy hidden>${icon.link}<span>Copy link</span></button>
      <button type="button" class="btn done" data-done aria-pressed="false" hidden>${icon.check}<span>Mark as done</span></button>
    </div>
    <dl class="before">
      <div><dt>Listen for</dt><dd>${L.listenFor}</dd></div>
      <div><dt>Who speaks</dt><dd>${L.speakers}</dd></div>
      <div><dt>Use it in</dt><dd>${L.tasks}</dd></div>
    </dl>
    <nav class="jump" aria-label="On this page"><a href="#transcript">Transcript</a><a href="#ideas">Key ideas</a><a href="#words">Words</a><a href="#check">Questions</a></nav>
  </div>
  <div class="read">
    <section id="transcript" class="transcript${talk ? " talk" : ""}" aria-labelledby="h-t">
      <div class="sec-head"><h2 id="h-t">Transcript</h2>
        <div class="reader" hidden>
          <button type="button" class="chip" data-follow aria-pressed="true" hidden>Follow film</button>
          <button type="button" class="chip" data-hide aria-pressed="false">Hide words</button>
          <span class="sizes" role="group" aria-label="Text size"><button type="button" class="chip" data-size="-1" aria-label="A− Smaller text">A−</button><button type="button" class="chip" data-size="1" aria-label="A+ Larger text">A+</button></span>
        </div></div>
      ${titled.length > 2 ? html`<details class="contents"><summary>Parts of this film</summary><ol>${titled.map((p) => html`<li><a href="#${p.paras[0].id}" data-t="${p.t}"><span>${p.title}</span> <time>${clock(p.t)}</time></a></li>`)}</ol></details>` : ""}
      <p class="covered" hidden>The words are hidden. Listen first, then press “Show words” and check what you heard.</p>
      <div class="lines">${L.parts.map((p) => html`${p.title ? html`<h3>${p.title}</h3>` : ""}${p.paras.map((q) => html`
        <div class="para" id="${q.id}">${q.t === null ? "" : html`<a class="time" href="#${q.id}" data-t="${q.t}"><span class="vh">Go to </span>${clock(q.t)}</a>`}<p>${q.speaker ? html`<b class="who">${q.speaker}</b> ` : ""}${q.lines.map((x, i) => html`${i ? " " : ""}<span${x.t === null ? "" : raw(` data-t="${x.t}"`)}>${link(x.text)}</span>`)}</p></div>`)}`)}
      </div>
    </section>
    ${L.keyIdeas.length ? html`<section id="ideas" aria-labelledby="h-i"><h2 id="h-i">Key ideas</h2><ul class="ideas">${L.keyIdeas.map((x) => html`<li>${x}</li>`)}</ul></section>` : ""}
    ${L.words.length ? html`<section id="words" aria-labelledby="h-w"><h2 id="h-w">Words to know</h2><dl class="words">${L.words.map((w) => html`<div id="w-${slugify(w.word)}"><dt>${w.word} <i>${w.type}</i></dt><dd>${w.meaning}</dd></div>`)}</dl></section>` : ""}
    ${L.questions.length ? html`<section id="check" aria-labelledby="h-c"><h2 id="h-c">Questions</h2><p class="lead">Answer in your head first. Then open the answer.</p>${L.questions.map((q) => html`<details class="q"><summary>${q.q}</summary><p>${q.a}</p></details>`)}</section>` : ""}
    ${L.credits.length ? html`<section class="credits" aria-labelledby="h-p"><h2 id="h-p">Picture credits</h2><ul>${L.credits.map((x) => html`<li>${x}</li>`)}</ul></section>` : ""}
  </div>
  </article>
  <nav class="wrap onward" aria-label="More videos">
    <div class="pn">${L.prev ? html`<a class="go back" href="${S.u(L.prev.path)}" rel="prev">${icon.prev}<span><small>Before: ${L.prev.ref}</small>${L.prev.title}</span></a>` : html`<span></span>`}
    ${L.next ? html`<a class="go" href="${S.u(L.next.path)}" rel="next"><span><small>Next: ${L.next.ref}</small>${L.next.title}</span>${icon.next}</a>` : html`<a class="go" href="${S.u(b.path)}"><span><small>You have reached the end</small>All videos in ${b.title}</span>${icon.next}</a>`}</div>
    <div class="reel"><h2><a href="${S.u(c.path)}">Chapter ${c.number}: ${c.title}</a></h2>${knots(S, c.lessons, L)}</div>
  </nav>`;

  const learning = { "@type": "LearningResource", "@id": S.abs(L.path), name: `${L.ref}: ${L.title}`, description: L.summary, inLanguage: "en", learningResourceType: "Lecture and transcript", educationalLevel: b.level, timeRequired: `PT${L.duration}S`, isPartOf: { "@type": "Book", name: `${b.series}: ${b.title}`, author: { "@type": "Person", name: b.author }, url: S.abs(b.path) }, publisher: { "@type": "Organization", name: S.config.publisher }, copyrightNotice: `© ${S.year} ${S.config.publisher}. All rights reserved.`, usageInfo: S.abs("/copyright/"), keywords: L.keywords.join(", ") };
  const video = L.ready && { "@type": "VideoObject", name: L.title, description: L.summary, thumbnailUrl: [S.origin + S.asset(`img/${b.code}/${L.slug}.jpg`)], uploadDate: `${L.published}T00:00:00+05:30`, duration: `PT${Math.floor(L.duration / 60)}M${L.duration % 60}S`, embedUrl: `https://www.youtube.com/embed/${L.youtube}`, url: S.abs(L.path), transcript: text, inLanguage: "en",
    ...(titled.length > 1 ? { hasPart: titled.map((p, i) => ({ "@type": "Clip", name: p.title, startOffset: Math.floor(p.t), endOffset: Math.floor(titled[i + 1]?.t ?? L.duration), url: `${S.abs(L.path)}#${p.paras[0].id}` })) } : {}) };
  return { path: L.path, ref: L.id, title: `${L.title} (${b.title}, ${L.ref})`, description: L.summary, book: b, band, main, scripts: ["lesson.js"], image: S.asset(`img/${b.code}/${L.slug}.jpg`), type: L.ready ? "video.other" : "article",
    data: [learning, ...(video ? [video] : []), crumbData(S, [["Insight", "/"], ...trail, [L.ref, null]])], bodyClass: "is-lesson" };
}
