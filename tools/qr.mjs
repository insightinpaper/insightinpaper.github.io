// Makes the QR codes, the print sheet and the link map in /qr. Run: npm run qr
// Every address is written to permanent-links.json. From then on the build refuses to run if one of those pages is missing.
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";
import qrcode from "./vendor/qrcode.mjs";
import { ROOT, loadSite } from "./lib/content.mjs";
import { esc } from "./lib/html.mjs";
import { readLinks, saveLinks } from "./lib/links.mjs";

const site = loadSite(); if (site.problems.length) { console.error(site.problems.join("\n")); process.exit(1); }
const reg = readLinks(), today = new Date().toISOString().slice(0, 10), known = new Map(reg.links.map((l) => [l.path, l]));
reg.about = "Every address that is, or may be, printed in a book. Never delete a line. The build stops if a page for one of these addresses is missing.";
const want = site.books.flatMap((b) => [{ path: b.path, ref: b.title }, ...b.lessons.map((L) => ({ path: L.path, ref: `${b.title}, ${L.ref}` }))]);
for (const w of want) if (!known.has(w.path)) { const l = { ...w, added: today, approved: null }; reg.links.push(l); known.set(w.path, l); }
saveLinks(reg);

const OUT = join(ROOT, "qr"); rmSync(OUT, { recursive: true, force: true });
const matrix = (text) => { const q = qrcode(0, "Q"); q.addData(text, "Byte"); q.make(); const n = q.getModuleCount(); return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => q.isDark(y, x))); };
const Z = 4; // quiet zone, in modules
const svg = (m) => { const n = m.length + Z * 2; let d = ""; m.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x]) { let w = 1; while (r[x + w]) w++; d += `M${x + Z} ${y + Z}h${w}v1h-${w}z`; x += w; } }); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path d="${d}"/></svg>`; };
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); o.writeUInt32BE((c ^ 0xffffffff) >>> 0, o.length - 4); return o; };
const png = (m, s) => { // 1-bit black and white, sharp at any print size
  const n = (m.length + Z * 2) * s, row = Math.ceil(n / 8), raw = Buffer.alloc((row + 1) * n, 0xff);
  for (let y = 0; y < n; y++) { raw[y * (row + 1)] = 0; const my = Math.floor(y / s) - Z; for (let x = 0; x < n; x++) if (m[my]?.[Math.floor(x / s) - Z]) raw[y * (row + 1) + 1 + (x >> 3)] &= ~(128 >> (x & 7)); }
  const h = Buffer.alloc(13); h.writeUInt32BE(n); h.writeUInt32BE(n, 4); h[8] = 1; const ppm = Buffer.alloc(9); ppm.writeUInt32BE(47244); ppm.writeUInt32BE(47244, 4); ppm[8] = 1;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", h), chunk("pHYs", ppm), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
};
const host = site.origin + site.base, rows = [], cards = [];
const csv = (v) => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
for (const b of site.books) {
  mkdirSync(join(OUT, b.code), { recursive: true });
  for (const x of [{ path: b.path, name: `${b.code}-book`, ref: "Whole book", title: b.title }, ...b.lessons.map((L) => ({ path: L.path, name: `${b.code}-${L.slug}`, ref: L.ref, title: L.bookTitle, L }))]) {
    const url = host + x.path, m = matrix(url), ok = known.get(x.path).approved === url;
    writeFileSync(join(OUT, b.code, `${x.name}.svg`), svg(m)); writeFileSync(join(OUT, b.code, `${x.name}.png`), png(m, 24));
    rows.push([b.title, x.ref, x.title, x.L?.title || "", url, x.L?.youtube ? `https://youtu.be/${x.L.youtube}` : "", x.L ? (x.L.ready ? "film ready" : "film coming soon") : "", ok ? "approved for print" : "NOT APPROVED FOR PRINT", `qr/${b.code}/${x.name}.svg`]);
    cards.push(`<figure class="${ok ? "" : "no"}">${svg(m)}<figcaption><b>${esc(b.title)}: ${esc(x.ref)}</b>${esc(x.title)}<code>${esc(url.replace("https://", ""))}</code>${ok ? "" : "<strong>Not approved for print</strong>"}</figcaption></figure>`);
  }
}
writeFileSync(join(OUT, "link-map.csv"), "\uFEFF" + [["Book", "Number in the book", "Title in the book", "Title of the film", "QR address", "YouTube", "Film", "Print status", "QR file"], ...rows].map((r) => r.map(csv).join(",")).join("\r\n") + "\r\n");
const left = rows.filter((r) => r[7].startsWith("NOT")).length;
writeFileSync(join(OUT, "print-sheet.html"), `<!doctype html><html lang="en"><meta charset="utf-8"><title>QR codes for the Insight books</title><style>@page{size:A4;margin:12mm}body{font:10pt/1.35 system-ui,sans-serif;margin:0;color:#000}h1{font-size:15pt;margin:0 0 2mm}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:7mm 6mm;margin-top:6mm}figure{margin:0;break-inside:avoid;display:grid;grid-template-columns:24mm 1fr;gap:3mm;align-items:start}svg{width:24mm;height:24mm}b{display:block}code{display:block;font-size:7pt;overflow-wrap:anywhere;margin-top:1mm}strong{display:block;font-size:8pt;border:1px solid;padding:0 1mm;margin-top:1mm}</style><h1>QR codes for the Insight books</h1><p>${left ? `<b>${left} of ${rows.length} codes are not approved for print yet.</b> Publish the website, then run “npm run approve”.` : "All codes were tested on the live website and are approved for print."} Print each code at 20 mm or larger, black on white, with the white border.</p><div class="grid">${cards.join("")}</div></html>`);
console.log(`${rows.length} QR codes for ${host}/ are in the qr folder. Not approved for print yet: ${left}.`);
