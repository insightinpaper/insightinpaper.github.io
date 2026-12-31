// Shows the built website on this computer, the way GitHub Pages does: npm run serve
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { gzipSync } from "node:zlib";
import { ROOT, loadSite } from "./lib/content.mjs";
const DIST = join(ROOT, "dist"), { base } = loadSite(), port = Number(process.env.PORT || 4173);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".webmanifest": "application/manifest+json" };
createServer((q, s) => {
  const p = decodeURIComponent(new URL(q.url, "http://x").pathname), rel = p.startsWith(base) ? p.slice(base.length) : p;
  let f = join(DIST, rel), code = 200;
  if (!f.startsWith(DIST)) { s.writeHead(400).end(); return; }
  if (existsSync(f) && statSync(f).isDirectory()) { if (!p.endsWith("/")) { s.writeHead(301, { location: p + "/" }).end(); return; } f = join(f, "index.html"); }
  if (!existsSync(f)) { f = join(DIST, "404.html"); code = 404; }
  let body = readFileSync(f); const h = { "content-type": types[extname(f)] || "application/octet-stream", "cache-control": "max-age=600" };
  if (/html|javascript|json|svg|xml|text/.test(h["content-type"]) && /gzip/.test(q.headers["accept-encoding"] || "")) { body = gzipSync(body); h["content-encoding"] = "gzip"; }
  s.writeHead(code, h).end(q.method === "HEAD" ? undefined : body);
}).listen(port, () => console.log(`Open http://localhost:${port}${base}/`));
