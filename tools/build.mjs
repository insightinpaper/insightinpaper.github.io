// Turns /content into the finished website in /dist. Needs only Node. Usage: npm run build   (SITE_URL=https://... to override the address)
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, existsSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { createHash } from "node:crypto";
import { ROOT, loadSite } from "./lib/content.mjs";
import { layout } from "../src/templates/layout.mjs";
import { lessonPage } from "../src/templates/lesson.mjs";
import * as P from "../src/templates/pages.mjs";
import { setWordmark } from "../src/templates/parts.mjs";
import { esc } from "./lib/html.mjs";

const t0 = Date.now(), DIST = join(ROOT, "dist"), read = (p) => readFileSync(join(ROOT, p), "utf8"), bytes = (p) => readFileSync(join(ROOT, p));
const site = loadSite();
const stop = (list) => { if (list.length) { console.error(`\nThe website was not built. Please fix:\n${list.map((x) => "  - " + x).join("\n")}\n`); process.exit(1); } };

// Printed addresses must never disappear.
const { links } = existsSync(join(ROOT, "permanent-links.json")) ? JSON.parse(read("permanent-links.json")) : { links: [] };
const live = new Set([...site.books.map((b) => b.path), ...site.books.flatMap((b) => b.chapters.map((c) => c.path)), ...site.lessons.map((L) => L.path)]);
for (const l of links) if (!live.has(l.path)) site.problems.push(`${l.path} is a permanent address (${l.ref}) and may be printed in a book, but no page is made for it. Put the lesson file back.`);
stop(site.problems);

rmSync(DIST, { recursive: true, force: true }); mkdirSync(join(DIST, "a"), { recursive: true });
const put = (p, data) => { const f = join(DIST, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, data); };
const hash = (d, n = 8) => createHash("sha256").update(d).digest("hex").slice(0, n), sha = (d) => `'sha256-${createHash("sha256").update(d).digest("base64")}'`;
const u = (p) => site.base + p, assets = new Map();
const asset = (name) => { const a = assets.get(name); if (!a) throw new Error(`Missing file for the website: ${name}. For pictures, run: npm run images`); return a; };
const addAsset = (name, data) => { const i = name.lastIndexOf("."), out = `a/${name.slice(0, i)}.${hash(data)}${name.slice(i)}`; put(out, data); assets.set(name, u("/" + out)); };

for (const f of readdirSync(join(ROOT, "src/fonts"))) if (f.endsWith(".woff2")) addAsset(f, bytes(`src/fonts/${f}`));
for (const b of site.books) {
  for (const w of [240, 480]) { const f = `content/images/made/${b.code}/cover-${w}.webp`; if (existsSync(join(ROOT, f))) addAsset(`img/${b.code}/cover-${w}.webp`, bytes(f)); }
  b.coverSize = jpegSize(bytes(`content/books/${b.code}/cover.jpg`));
  for (const L of b.lessons) { for (const w of [320, 640, 1120]) { const f = `content/images/made/${b.code}/${L.slug}-${w}.webp`; if (existsSync(join(ROOT, f))) addAsset(`img/${b.code}/${L.slug}-${w}.webp`, bytes(f)); } addAsset(`img/${b.code}/${L.slug}.jpg`, bytes(`content/images/${b.code}/${L.slug}.jpg`)); }
}
addAsset("img/share.jpg", bytes("src/static/share.jpg"));
function jpegSize(b) { for (let i = 2; i < b.length;) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); } return [900, 1260]; }

// Search files: one small index, and one file of spoken lines for each book (loaded only when someone searches).
const flat = (s) => " " + s.replace(/[^\p{L}\p{N}.%°’'-]+/gu, " ").trim();
addAsset("search.json", JSON.stringify(site.lessons.map((L) => ({ id: L.id, n: L.number, r: L.ready ? 1 : 0, name: `${L.book.title}, ${L.ref}: ${L.title}`, text: flat([L.ref, L.title, L.bookTitle, L.summary, L.chapter.title, L.book.title, L.book.level, L.speakers, L.tasks, ...L.keywords, ...L.words.map((w) => w.word)].join(" ")) }))));
for (const b of site.books) addAsset(`spoken-${b.code}.json`, JSON.stringify(b.lessons.flatMap((L) => L.parts.flatMap((p) => p.paras.map((q) => [L.id, q.id, `${b.title}, ${L.ref}${q.t === null ? "" : " at " + Math.floor(q.t / 60) + ":" + String(Math.floor(q.t % 60)).padStart(2, "0")}`, q.lines.map((x) => x.text).join(" ")])))));
const spokenMap = JSON.stringify(Object.fromEntries(site.books.map((b) => [b.code, asset(`spoken-${b.code}.json`)])));
const squeeze = (js) => js.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("//")).join("\n");
for (const f of ["core.js", "lesson.js", "library.js", "missing.js"]) addAsset(f, squeeze(read(`src/scripts/${f}`)).replaceAll("ASSET_SEARCH", JSON.stringify(asset("search.json"))).replaceAll("ASSET_SPOKEN", spokenMap));

const themes = site.books.map((b) => `[data-book=${b.code}]{--deep:${b.theme.deep};--mid:${b.theme.mid}}`).join("");
const css = read("src/styles/main.css").replace("/* BOOK_THEMES */", themes).replace("FONT_TEXT_400", asset("text-400.woff2")).replace("FONT_TEXT_700", asset("text-700.woff2")).replace("FONT_DISPLAY_800", asset("display-800.woff2"))
  .replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "").replace(/;}/g, "}");
const theme = read("src/scripts/theme.js").trim();
const S = {
  ...site, u, asset, abs: (p) => site.origin + u(p), year: new Date().getFullYear(), featured: (site.config.featured || []).map((id) => site.lessons.find((L) => L.id === id)),
  styleTag: `<style>${css}</style>`, themeScript: `<script>${theme}</script>`,
  csp: ["default-src 'none'", `script-src 'self' ${sha(theme)} https://www.youtube.com`, `style-src 'self' ${sha(css)}`, "img-src 'self' data:", "font-src 'self'", "connect-src 'self'", "frame-src https://www.youtube.com https://www.youtube-nocookie.com", "manifest-src 'self'", "worker-src 'self'", "base-uri 'none'", "form-action 'self'"].join("; "),
};
setWordmark(read("src/static/wordmark.txt").trim());

const pages = [P.homePage(S), P.libraryPage(S), P.helpPage(S), P.aboutPage(S), P.copyrightPage(S), P.notFoundPage(S), P.offlinePage(S), ...site.books.flatMap((b) => [P.bookPage(S, b), ...b.chapters.map((c) => P.chapterPage(S, c)), ...b.lessons.map((L) => lessonPage(S, L))])];
for (const p of pages) put(p.path.endsWith("/") ? p.path.slice(1) + "index.html" : p.path.slice(1), String(layout(S, p)).replace(/>\s*\n\s*</g, "><").replace(/\n\s+/g, "\n"));

for (const f of ["icon-192.png", "icon-512.png", "apple-touch-icon.png", "favicon.svg", "favicon.ico"]) copyFileSync(join(ROOT, "src/static", f), join(DIST, f));
put("manifest.webmanifest", JSON.stringify({ name: "Insight videos and transcripts", short_name: site.config.name, start_url: u("/"), scope: u("/"), display: "minimal-ui", background_color: "#11323E", theme_color: "#11323E", icons: [192, 512].map((s) => ({ src: u(`/icon-${s}.png`), sizes: `${s}x${s}`, type: "image/png", purpose: "any" })) }));
put("robots.txt", `# ${S.config.publisher}: all rights reserved. Using this content to train AI is not allowed.\n${["GPTBot", "CCBot", "Google-Extended", "ClaudeBot", "anthropic-ai", "Applebot-Extended", "Bytespider", "Meta-ExternalAgent", "Amazonbot", "cohere-ai"].map((b) => `User-agent: ${b}`).join("\n")}\nDisallow: /\n\nUser-agent: *\nAllow: /\n\nSitemap: ${S.abs("/sitemap.xml")}\n`);
put("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => !p.robots).map((p) => `<url><loc>${esc(S.abs(p.path))}</loc></url>`).join("\n")}\n</urlset>\n`);
put(".nojekyll", "");
const core = ["text-400.woff2", "text-700.woff2", "display-800.woff2", "core.js", "lesson.js", "library.js", "missing.js"].map(asset);
put("sw.js", squeeze(read("src/scripts/sw.js")).replace("BUILD_ID", hash([...assets.values()].join() + css)).replaceAll("BASE_PATH", site.base).replace("CORE_FILES", JSON.stringify(core)));
console.log(`Built ${pages.length} pages for ${site.origin}${site.base}/ in ${Date.now() - t0} ms. ${site.lessons.filter((L) => L.ready).length} of ${site.lessons.length} films are on YouTube.`);
