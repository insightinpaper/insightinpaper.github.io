// Checks the finished website in /dist: links, pictures, page rules and sizes. Run: npm test
// Add --online to ask YouTube whether every film can be played: npm run check -- --online
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { gzipSync } from "node:zlib";
import { ROOT, loadSite } from "./lib/content.mjs";
import { readLinks } from "./lib/links.mjs";
const DIST = join(ROOT, "dist"), site = loadSite(), bad = [...site.problems], note = [];
if (!existsSync(DIST)) { console.error("There is no dist folder. Run: npm run build"); process.exit(1); }
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
const pages = walk(DIST).filter((f) => f.endsWith(".html")), text = new Map(pages.map((f) => [f, readFileSync(f, "utf8")]));
const ids = new Map(pages.map((f) => [f, new Set([...text.get(f).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
const titles = new Map(), un = (s) => s.replace(/&amp;/g, "&");
const target = (from, href) => { const u = new URL(un(href), site.origin + site.base + "/" + relative(DIST, from)); if (u.origin !== site.origin) return null; let p = decodeURIComponent(u.pathname).slice(site.base.length); if (p.endsWith("/")) p += "index.html"; return { file: join(DIST, p), hash: decodeURIComponent(u.hash.slice(1)) }; };
let links = 0;
for (const f of pages) {
  const h = text.get(f), n = relative(DIST, f), say = (m) => bad.push(`${n}: ${m}`);
  for (const m of h.matchAll(/\s(?:href|src)="([^"]+)"/g)) { if (/^(https?:|mailto:|data:)/.test(m[1]) && !m[1].startsWith(site.origin)) { if (!m[1].startsWith("https:") && !m[1].startsWith("mailto:") && !m[1].startsWith("data:")) say(`not a secure link: ${m[1]}`); continue; } links++; const t = target(f, m[1]); if (!existsSync(t.file)) say(`broken link ${m[1]}`); else if (t.hash && ids.get(t.file) && !ids.get(t.file).has(t.hash)) say(`the link ${m[1]} points to a place that does not exist`); }
  for (const m of h.matchAll(/srcset="([^"]+)"/g)) for (const s of m[1].split(",")) if (!existsSync(target(f, s.trim().split(" ")[0]).file)) say(`missing picture ${s.trim()}`);
  if ((h.match(/<h1[\s>]/g) || []).length !== 1) say("a page needs exactly one h1");
  const all = [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]); for (const d of new Set(all.filter((x, i) => all.indexOf(x) !== i))) say(`the id "${d}" is used twice`);
  const levels = [...h.matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]); levels.forEach((l, i) => { if (i && l > levels[i - 1] + 1) say(`heading level jumps from h${levels[i - 1]} to h${l}`); });
  for (const m of h.matchAll(/<img [^>]*>/g)) if (!/ alt="/.test(m[0]) || !/ width="/.test(m[0])) say(`a picture has no alt text or size: ${m[0].slice(0, 80)}`);
  const t = h.match(/<title>([^<]+)/)?.[1], d = h.match(/name="description" content="([^"]*)"/)?.[1]; if (!t || !d) say("title or description is missing"); if (titles.has(t)) say(`same title as ${titles.get(t)}`); titles.set(t, n);
  for (const m of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) try { JSON.parse(m[1]); } catch { say("the structured data is not valid"); }
  if (/undefined|\[object Object\]|NaN/.test(h.replace(/<script[\s\S]*?<\/script>/g, ""))) say('the page contains "undefined"');
  if (/<iframe/.test(h)) say("a player is loaded before the student asks for it");
  const kb = gzipSync(h).length / 1024; if (kb > (n.startsWith("library") ? 150 : 40)) say(`the page is too heavy (${kb.toFixed(0)} KB)`);
}
for (const L of site.lessons) {
  if (L.keyIdeas.length < 2) note.push(`${L.id}: fewer than two key ideas`); if (!L.words.length) note.push(`${L.id}: no vocabulary`); if (!L.questions.length) note.push(`${L.id}: no questions`);
  if (L.words.some((w) => !w.word || !w.meaning) || L.questions.some((q) => !q.q || !q.a)) bad.push(`${L.id}: a word or a question is empty`);
}
for (const l of readLinks().links) if (!existsSync(join(DIST, l.path, "index.html"))) bad.push(`${l.path}: a permanent address has no page`);
const secret = /(gh[pousr]_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}|sk_[a-z0-9]{20,}|-----BEGIN)/; for (const f of walk(DIST)) if (/\.(html|js|json|txt|csv)$/.test(f) && secret.test(readFileSync(f, "utf8"))) bad.push(`${relative(DIST, f)}: this looks like a password or key`);
const js = walk(join(DIST, "a")).filter((f) => f.endsWith(".js")).reduce((a, f) => a + gzipSync(readFileSync(f)).length, 0) / 1024; if (js > 30) bad.push(`the scripts are too heavy (${js.toFixed(0)} KB)`);
if (process.argv.includes("--online")) {
  await Promise.all(site.lessons.filter((L) => L.ready).map(async (L) => { try { const r = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${L.youtube}`, { signal: AbortSignal.timeout(15000) }); if (!r.ok) bad.push(`${L.id}: YouTube does not play ${L.youtube} (${r.status})`); } catch (e) { note.push(`${L.id}: YouTube could not be reached`); } }));
}
if (note.length) console.log(`Notes:\n${note.map((x) => "  - " + x).join("\n")}`);
if (bad.length) { console.error(`Problems:\n${bad.map((x) => "  - " + x).join("\n")}`); process.exit(1); }
console.log(`All good: ${pages.length} pages, ${links} links, ${site.lessons.length} lessons, ${js.toFixed(1)} KB of script, ${(walk(DIST).reduce((a, f) => a + statSync(f).size, 0) / 1048576).toFixed(1)} MB in all.`);
