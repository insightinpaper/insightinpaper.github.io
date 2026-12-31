// Starts a new lesson. With a subtitle file, the transcript and its times are made for you.
// Example: npm run new ls3 3-5 "Title of the film" subtitles.srt
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./lib/content.mjs";
const [book, num, title, srt] = process.argv.slice(2), slug = (num || "").replace(".", "-");
const stop = (m) => { console.error(m + '\nExample: npm run new ls3 3-5 "Title of the film" subtitles.srt'); process.exit(1); };
if (!/^\d+-\d+$/.test(slug) || !title) stop("Give the book, the number and the title.");
if (!existsSync(join(ROOT, "content/books", book, "book.json"))) stop(`There is no book "${book}". Make content/books/${book}/book.json first.`);
const file = join(ROOT, "content/lessons", book, `${slug}.json`), tfile = join(ROOT, "content/transcripts", book, `${slug}.txt`);
if (existsSync(file)) stop(`${book} ${slug} exists already. Nothing was changed.`);
let lines = ["[0:00.0] Write the first line here."], duration = 60;
if (srt) {
  const cues = readFileSync(srt, "utf8").replace(/^\uFEFF/, "").replace(/\r/g, "").split(/\n\n+/).map((b) => { const m = b.match(/(?:(\d+):)?(\d\d):(\d\d)[.,](\d+)\s*-->\s*(?:(\d+):)?(\d\d):(\d\d)[.,](\d+)[^\n]*\n([\s\S]+)/); return m && { t: (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + +`0.${m[4]}`, e: (+m[5] || 0) * 3600 + +m[6] * 60 + +m[7], text: m[9].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() }; }).filter(Boolean);
  if (!cues.length) stop(`No subtitles were found in ${srt}.`);
  duration = Math.ceil(cues.at(-1).e) + 2; lines = []; let cur = null, words = 0;
  for (const c of cues) { if (!cur) cur = { t: c.t, text: c.text }; else cur.text += " " + c.text; if (/[.?!…]["”’]?$/.test(cur.text)) { const s = cur.t; lines.push(`[${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}] ${cur.text}`); words += cur.text.split(" ").length; cur = null; if (words > 55) { lines.push(""); words = 0; } } }
  if (cur) lines.push(`[${Math.floor(cur.t / 60)}:${(cur.t % 60).toFixed(1).padStart(4, "0")}] ${cur.text}`);
}
for (const d of ["lessons", "transcripts", "images"]) mkdirSync(join(ROOT, "content", d, book), { recursive: true });
writeFileSync(tfile, lines.join("\n").trim() + "\n");
writeFileSync(file, JSON.stringify({ number: slug.replace("-", "."), title, bookTitle: title, medium: "video", youtube: "", published: "", duration, summary: "Write one or two sentences about the film.", about: "", speakers: "", listenFor: "", tasks: "", keyIdeas: [], words: [{ word: "", type: "noun", meaning: "" }], questions: [{ q: "", a: "" }], keywords: [] }, null, 2) + "\n");
console.log(`Made:\n  content/lessons/${book}/${slug}.json\n  content/transcripts/${book}/${slug}.txt\nNext: fill in the lesson file, add a 1280 x 720 picture at content/images/${book}/${slug}.jpg, then run: npm run images`);
