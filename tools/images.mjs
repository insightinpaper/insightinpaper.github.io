// Makes the small WebP pictures the site uses. Run after you add or change a picture: npm run images
// Needs "sharp" (npm install). The results are saved in content/images/made, so the normal build needs nothing installed.
import { readdirSync, mkdirSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./lib/content.mjs";
let sharp;
try { sharp = (await import("sharp")).default; } catch { console.error('This step needs the "sharp" package. Run: npm install'); process.exit(1); }
const jobs = [];
const add = (src, out, width, q) => { if (!existsSync(out) || statSync(out).mtimeMs < statSync(src).mtimeMs) jobs.push(sharp(src).resize({ width, withoutEnlargement: true }).webp({ quality: q, effort: 6 }).toFile(out)); };
for (const code of readdirSync(join(ROOT, "content/books"))) {
  if (code.startsWith(".")) continue;
  const made = join(ROOT, "content/images/made", code); mkdirSync(made, { recursive: true });
  const cover = join(ROOT, "content/books", code, "cover.jpg");
  add(cover, join(made, "cover-240.webp"), 240, 78); add(cover, join(made, "cover-480.webp"), 480, 76);
  const dir = join(ROOT, "content/images", code);
  if (existsSync(dir)) for (const f of readdirSync(dir).filter((x) => x.endsWith(".jpg"))) for (const [w, q] of [[320, 68], [640, 66], [1120, 66]]) add(join(dir, f), join(made, f.replace(".jpg", `-${w}.webp`)), w, q);
}
await Promise.all(jobs); console.log(`Pictures made: ${jobs.length}`);
