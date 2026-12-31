# Insight: the companion website

Every QR code in an Insight book opens one page of this website: the video, the full transcript, key ideas, vocabulary and questions.

The website is made from simple text files. You change a file, and all the pages are made again for you. Nothing here costs money, and there is no server to look after.

## The most common jobs

You need [Node](https://nodejs.org) 20 or newer. Open a terminal in this folder.

### A film is now on YouTube

```bash
npm run video ls3 2-4 https://youtu.be/AbCdEfGhIjK
```

Use the same command to change a film later. The page address and the printed QR code stay the same.

### Look at the website on this computer

```bash
npm test
npm run serve
```

`npm test` builds the website and checks it. If something is wrong, it tells you which file to fix. Then open http://localhost:4173.

### Correct a transcript or a text

Open the file, change it, save it, and run `npm test`.

| What | Where |
|---|---|
| Title, vocabulary, questions, YouTube ID | `content/lessons/ls3/2-4.json` |
| Transcript | `content/transcripts/ls3/2-4.txt` |
| Picture (1280 x 720 JPG) | `content/images/ls3/2-4.jpg` |
| Book title, chapters, colours, cover | `content/books/ls3/` |
| Website name and address, films on the home page | `site.config.json` |

A transcript looks like this. The time is optional. An empty line starts a new paragraph.

```
## A pile of stones

[1:25.4] From the literature on learning, we can describe two main conceptions of learning.
[1:30.7] Student A: A name and a colon show who is speaking.
```

### Add a lesson

```bash
npm run new ls3 3-5 "Title of the film" subtitles.srt
```

The subtitle file is optional. With it, the transcript and its times are made for you. Fill in the lesson file, add the picture, and then run:

```bash
npm install
npm run images
npm test
npm run qr
```

### Add a book

1. Choose a short code that will never change, for example `ls4`.
2. Copy `content/books/ls3` to `content/books/ls4`. Change the text, the colours, the chapters and `cover.jpg` in it.
3. Add the lessons with `npm run new ls4 1-1 "Title"`.

**A new edition:** if the video numbers stay the same, keep the code. If they change, give the new edition a new code (for example `ls3b`) and leave the old one online, because old books are still in use.

## Publishing

Every push to the `main` branch on GitHub builds, checks and publishes the website (`.github/workflows/publish.yml`). If a check fails, the old website stays online.

First time only:
1. Put this folder in a **public** GitHub repository. For the address `https://NAME.github.io`, the repository must be called `NAME.github.io`.
2. On GitHub, open Settings, then Pages. Under "Source", choose "GitHub Actions".
3. The `url` in `site.config.json` must be the real address. The publishing step checks this.

## QR codes and permanent addresses

- Addresses are short and follow the book: Video 2.4 in Language Skills III is `/ls3/2-4/`.
- `permanent-links.json` lists every address that may be printed. **Never delete a line.** The build stops if one of these pages is missing.
- `npm run qr` makes everything in `qr/`: SVG (best for print), PNG, a print sheet, and `link-map.csv`, which opens in Excel and connects each book number, address and YouTube film.
- **Before printing**, publish the website and run `npm run approve`. It opens every address on the live website. Only codes marked "approved for print" may go into a book.
- Print a code at 20 mm or larger, black on white, and keep the white border.

### The address is the one decision you cannot change later

**Now in use since 31 December 2026: `https://insightinpaper.github.io`**, from the GitHub account `insightinpaper`. Never rename or delete that account.

The address is inside every printed QR code. Decide it before you print.

- **Your own domain** (for example `insightbooks.in`) is the safest. You can move to another host later, and every printed code still works. It costs a small fee each year, and it must be renewed for as long as the books are in use.
- **A GitHub organisation** (`insightinpaper.github.io`) is free. The codes work as long as that organisation exists and keeps its name. If you add your own domain later, GitHub sends the old addresses to it.
- A personal account name is not a good choice. If the account is renamed or closed, every printed code stops working.

To change the address: change `url` in `site.config.json`, run `npm run qr`, publish, and run `npm run approve`.

## How it is built

- `tools/build.mjs` reads `content/`, uses the page templates in `src/templates/`, and writes the website to `dist/`. It installs nothing, so it will still work in years.
- `src/styles/main.css` holds the design. `src/scripts/` holds about 7 KB of script. Without JavaScript, every page can still be read.
- YouTube is contacted only when a student opens a film. YouTube counts a view only when its own play button starts the film, so the website never presses play. Do not change this.
- `sw.js` saves pages that a student has opened, so the text works without internet.
- `npm run test:browser` tests real pages in Chrome: phone sizes, accessibility, blocked YouTube, offline use, very slow internet and search. Run `npm install` once and keep `npm run serve` running. Test groups: `layout`, `access`, `limits`, `use`.
- `.github/workflows/watch.yml` checks every Monday that all films can still be played.

Limits of GitHub Pages: 1 GB of files and about 100 GB of traffic a month. A page with its picture is about 130 KB, so that is roughly 700,000 page visits a month. The films use YouTube's traffic, not yours.

## Rights

© Kalyani Publishers. All rights reserved. See `COPYRIGHT.md`. The publisher's name is set once, in `site.config.json`.

Keep the written permissions for the recordings and transcripts together with this project. The fonts are under the SIL Open Font Licence (`src/fonts/OFL.txt`), and the QR code maker in `tools/vendor` is under the MIT licence.
