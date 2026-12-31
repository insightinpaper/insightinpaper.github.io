// Connects a lesson to its YouTube video, or changes the video. The page address stays the same.
// Example: npm run video ls3 2-4 https://youtu.be/AbCdEfGhIjK
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT, YT_ID } from "./lib/content.mjs";
const [book, num, link] = process.argv.slice(2), slug = (num || "").replace(".", "-"), file = join(ROOT, "content/lessons", book || "", `${slug}.json`);
const id = (link || "").match(/(?:v=|youtu\.be\/|\/embed\/|\/shorts\/|\/video\/|^)([A-Za-z0-9_-]{11})(?:[?&/#]|$)/)?.[1];
const stop = (m) => { console.error(m + "\nExample: npm run video ls3 2-4 https://youtu.be/AbCdEfGhIjK"); process.exit(1); };
if (!book || !num || !link) stop("Give the book, the number and the YouTube link.");
if (!existsSync(file)) stop(`There is no lesson ${book} ${slug}.`);
if (!id || !YT_ID.test(id)) stop(`"${link}" is not a YouTube link or video ID.`);
try {
  const r = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`, { signal: AbortSignal.timeout(10000) });
  if (r.ok) console.log(`Found on YouTube: ${(await r.json()).title}`);
  else console.log(`Warning: YouTube says this video cannot be embedded or is not public (${r.status}). Make it Public or Unlisted before you publish.`);
} catch { console.log("Warning: YouTube could not be reached, so the video was not checked."); }
const L = JSON.parse(readFileSync(file, "utf8")), old = L.youtube; L.youtube = id; if (!L.published || old !== id) L.published = new Date().toISOString().slice(0, 10);
writeFileSync(file, JSON.stringify(L, null, 2) + "\n"); console.log(`${book} ${slug} (${L.title}): ${old || "no video"} -> ${id}. Now run: npm test`);
