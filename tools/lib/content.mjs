// Reads and checks everything in /content. The rest of the code only ever sees the result of loadSite().
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const json = (p) => {
  try { return JSON.parse(readFileSync(p, "utf8")); }
  catch (e) { throw new Error(`${p.replace(ROOT + "/", "")}: ${e.message}`); }
};

export const YT_ID = /^[A-Za-z0-9_-]{11}$/;
export const clock = (s) => {
  s = Math.max(0, Math.floor(s));
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`;
};
const seconds = (t) => t.split(":").reduce((a, b) => a * 60 + Number(b), 0);

/** Transcript text -> [{ title, t, paras: [{ id, t, speaker, lines: [{ t, text }] }] }] */
export function parseTranscript(text, file = "transcript") {
  const problems = [], parts = [], ids = new Set();
  let part = null, para = null, last = -1;
  text.replace(/^\uFEFF/, "").split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim(), at = `${file}:${i + 1}`;
    if (!line) { para = null; return; }
    if (line.startsWith("## ")) { part = { title: line.slice(3).trim(), t: null, paras: [] }; parts.push(part); para = null; return; }
    const m = line.match(/^\[(\d+(?::\d+){1,2}(?:\.\d+)?)\]\s*(?:([A-Z][\p{L}’'-]*(?: (?:[A-Z][\p{L}’'-]*|[A-Z0-9])){0,2}): )?(.+)$/u);
    let t = null, speaker = "", words = line;
    if (m) { t = seconds(m[1]); speaker = m[2] || ""; words = m[3]; }
    else if (line.startsWith("[")) problems.push(`${at}: this line starts with "[" but the time is not in the form [1:23.4]`);
    if (t !== null) { if (t < last) problems.push(`${at}: the time goes backwards`); last = t; }
    if (!part) { part = { title: "", t: null, paras: [] }; parts.push(part); }
    if (!para || speaker) { para = { t, speaker, lines: [] }; part.paras.push(para); }
    if (part.t === null) part.t = t;
    para.lines.push({ t, text: words });
  });
  for (const p of parts) for (const q of p.paras) {
    let id = q.t === null ? `p${ids.size + 1}` : `t${Math.floor(q.t)}`;
    while (ids.has(id)) id += "a";
    ids.add(id); q.id = id;
  }
  if (!parts.some((p) => p.paras.length)) problems.push(`${file}: the transcript is empty`);
  return { parts, problems };
}

export function loadSite() {
  const problems = [];
  const config = json(join(ROOT, "site.config.json"));
  const site = new URL(process.env.SITE_URL || config.url);
  const base = site.pathname.replace(/\/$/, "");
  const origin = site.origin;
  const books = readdirSync(join(ROOT, "content/books"), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => {
      const book = json(join(ROOT, "content/books", d.name, "book.json"));
      if (book.code !== d.name) problems.push(`content/books/${d.name}/book.json: "code" must be "${d.name}"`);
      if (!/^[a-z][a-z0-9-]*$/.test(d.name) || ["a", "library", "help", "about", "copyright", "offline"].includes(d.name))
        problems.push(`content/books/${d.name}: a book code uses small letters and numbers, and must not be a page name`);
      book.path = `/${book.code}/`;
      book.dir = `content/lessons/${book.code}`;
      return book;
    })
    .sort((a, b) => a.order - b.order);

  for (const book of books) {
    const dir = join(ROOT, book.dir);
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")) : [];
    book.lessons = files.map((f) => {
      const slug = f.slice(0, -5), file = `${book.dir}/${f}`, L = json(join(dir, f));
      if (!/^\d+-\d+$/.test(slug)) problems.push(`${file}: the file name must look like 2-4.json`);
      if (L.number !== slug.replace("-", ".")) problems.push(`${file}: "number" must be "${slug.replace("-", ".")}"`);
      for (const k of ["title", "bookTitle", "summary", "duration"]) if (!L[k]) problems.push(`${file}: "${k}" is missing`);
      if (L.youtube && !YT_ID.test(L.youtube)) problems.push(`${file}: "${L.youtube}" is not a YouTube video ID (11 letters, numbers, - or _)`);
      if (L.youtube && !/^\d{4}-\d\d-\d\d$/.test(L.published || "")) problems.push(`${file}: "published" needs a date like 2026-12-31`);
      const tp = join(ROOT, "content/transcripts", book.code, `${slug}.txt`);
      let parts = [];
      if (!existsSync(tp)) problems.push(`${file}: no transcript at content/transcripts/${book.code}/${slug}.txt`);
      else { const r = parseTranscript(readFileSync(tp, "utf8"), `content/transcripts/${book.code}/${slug}.txt`); parts = r.parts; problems.push(...r.problems); }
      const lastLine = parts.at(-1)?.paras.at(-1)?.lines.at(-1);
      if (lastLine?.t > L.duration) problems.push(`${file}: the transcript runs past the end of the film (${clock(lastLine.t)} > ${clock(L.duration)})`);
      if (!existsSync(join(ROOT, "content/images", book.code, `${slug}.jpg`))) problems.push(`${file}: no picture at content/images/${book.code}/${slug}.jpg`);
      const [c, n] = slug.split("-").map(Number);
      return { ...L, book, slug, chapterNumber: c, order: c * 1000 + n, id: `${book.code}/${slug}`, path: `/${book.code}/${slug}/`,
        ref: `${L.medium === "audio" ? "Audio" : "Video"} ${L.number}`, ready: Boolean(L.youtube), parts,
        keyIdeas: L.keyIdeas || [], words: L.words || [], questions: L.questions || [], keywords: L.keywords || [], credits: L.credits || [] };
    }).sort((a, b) => a.order - b.order);
    const seen = new Map();
    book.lessons.forEach((L, i) => {
      L.prev = book.lessons[i - 1] || null; L.next = book.lessons[i + 1] || null;
      if (L.youtube) { if (seen.has(L.youtube)) problems.push(`${L.id}: same YouTube video as ${seen.get(L.youtube)}`); seen.set(L.youtube, L.id); }
      if (L.sameWordsAs) { L.same = book.lessons.find((x) => x.slug === L.sameWordsAs); if (!L.same) problems.push(`${L.id}: "sameWordsAs" points to ${L.sameWordsAs}, which does not exist`); }
    });
    book.chapters = (book.chapters || []).map((c) => ({ ...c, book, path: `/${book.code}/${c.number}/`, lessons: book.lessons.filter((L) => L.chapterNumber === c.number) }));
    book.chapters.forEach((c, i) => { c.prev = book.chapters[i - 1] || null; c.next = book.chapters[i + 1] || null; });
    for (const L of book.lessons) { L.chapter = book.chapters.find((c) => c.number === L.chapterNumber); if (!L.chapter) problems.push(`${L.id}: chapter ${L.chapterNumber} is not listed in book.json`); }
    book.minutes = Math.round(book.lessons.reduce((a, L) => a + L.duration, 0) / 60);
  }
  const lessons = books.flatMap((b) => b.lessons);
  for (const f of config.featured || []) if (!lessons.some((L) => L.id === f)) problems.push(`site.config.json: featured lesson "${f}" does not exist`);
  return { config, origin, base, books, lessons, problems };
}
