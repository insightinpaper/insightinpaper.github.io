import { html, raw } from "../../tools/lib/html.mjs";
import { icon, picture, cover, knots, lessonRow, crumbs, crumbData, clock } from "./parts.mjs";

const count = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

export function homePage(S) {
  const band = html`<div class="wrap hero">
    <svg class="thread" viewBox="0 0 1200 420" preserveAspectRatio="none" aria-hidden="true"><path d="M58 0C64 60 10 110 40 170s330 60 560 10S830 20 960 30s190 120 110 200-190 40-170-40 160-90 230 10 50 130 40 220"/></svg>
    <h1><span class="strip">Don’t just read English.</span> <span class="strip gold">Watch it.</span></h1>
    <p>Every video in your Insight book is here, with the words beside it. Find the number printed next to the QR code.</p>
    <p class="again" data-continue hidden></p>
  </div>`;
  const main = html`<div class="wrap shelves">${S.books.map((b, i) => html`
    <section class="shelf" data-book="${b.code}" aria-labelledby="b-${b.code}">
      <a class="shelf-cover" href="${S.u(b.path)}" tabindex="-1" aria-hidden="true">${cover(S, b, { eager: i < 2, sizes: "(min-width:700px) 150px, 92px" })}</a>
      <div class="shelf-head"><p class="kicker">${b.level}</p><h2 id="b-${b.code}"><a href="${S.u(b.path)}">${b.title}</a></h2><p>${b.blurb}</p></div>
      <div class="shelf-reels">${b.chapters.map((c) => html`<div class="reel"><h3><a href="${S.u(c.path)}">Chapter ${c.number}: ${c.title}</a></h3>${knots(S, c.lessons)}</div>`)}</div>
    </section>`)}
    <p class="legend"><span><i class="knot mini"></i> film ready</span> <span><i class="knot mini soon"></i> film coming soon, transcript ready</span></p>
  </div>
  ${S.featured.length ? html`<section class="wrap" aria-labelledby="h-f"><h2 id="h-f">Good ones to start with</h2><ul class="cards">${S.featured.map((L) => html`
    <li><a class="card" href="${S.u(L.path)}">${picture(S, L, { sizes: "(min-width:900px) 360px, (min-width:560px) 45vw, 92vw" })}<span class="card-text"><h3>${L.title}</h3><span class="meta">${L.book.title}, ${L.ref} <i>·</i> ${clock(L.duration)}</span></span></a></li>`)}</ul>
    <p class="more"><a class="btn" href="${S.u("/library/")}">${icon.search}<span>Search all ${S.lessons.length} videos</span></a></p></section>` : ""}`;
  return { path: "/", title: `${S.config.name}: videos and transcripts for your textbook`, description: S.config.description, band, main, bodyClass: "is-home",
    data: [{ "@type": "WebSite", name: S.config.name, url: S.abs("/"), description: S.config.description, potentialAction: { "@type": "SearchAction", target: `${S.abs("/library/")}?q={search_term_string}`, "query-input": "required name=search_term_string" } }] };
}

export function bookPage(S, b) {
  const trail = [["Insight", "/"], [b.title, null]], ready = b.lessons.filter((L) => L.ready).length;
  const band = html`<div class="wrap title book-title">${cover(S, b, { eager: true, sizes: "(min-width:700px) 200px, 104px" })}
    <div>${crumbs(S, trail)}<h1>${b.title}</h1><p class="inbook">${b.level}, ${b.course}. By ${b.author}.</p></div>
    <p class="blurb">${b.blurb} ${count(b.lessons.length, "video")}, about ${b.minutes} minutes in all${ready < b.lessons.length ? html`. ${ready === 1 ? "One film is" : `${ready} films are`} ready to watch now, and every transcript is ready to read` : ""}.</p></div>`;
  const main = html`<div class="wrap chapters">${b.chapters.map((c) => html`<section aria-labelledby="c-${c.number}"><h2 id="c-${c.number}"><a href="${S.u(c.path)}">Chapter ${c.number}: ${c.title}</a></h2><p class="lead">${c.intro}</p><ol class="rows">${c.lessons.map((L) => lessonRow(S, L))}</ol></section>`)}</div>`;
  return { path: b.path, ref: b.code, title: `${b.series}: ${b.title}`, description: `Videos and transcripts for ${b.series}: ${b.title} (${b.level}) by ${b.author}. ${b.blurb}`, book: b, band, main, type: "book",
    data: [{ "@type": "Book", name: `${b.series}: ${b.title}`, author: { "@type": "Person", name: b.author }, bookEdition: b.edition, inLanguage: "en", url: S.abs(b.path), image: S.origin + S.asset(`img/${b.code}/cover-480.webp`) }, crumbData(S, trail)] };
}

export function chapterPage(S, c) {
  const b = c.book, trail = [["Insight", "/"], [b.title, b.path], [`Chapter ${c.number}`, null]];
  const band = html`<div class="wrap title">${crumbs(S, trail.slice(1))}<div class="headline"><span class="disc big">${c.number}</span><div><h1>${c.title}</h1><p class="inbook">${c.intro}</p></div></div></div>`;
  const main = html`<div class="wrap chapters"><section aria-label="Videos in this chapter"><ol class="rows">${c.lessons.map((L) => lessonRow(S, L, 2))}</ol></section></div>
  <nav class="wrap onward" aria-label="Chapters"><div class="pn">${c.prev ? html`<a class="go back" href="${S.u(c.prev.path)}">${icon.prev}<span><small>Chapter ${c.prev.number}</small>${c.prev.title}</span></a>` : html`<a class="go back" href="${S.u(b.path)}">${icon.prev}<span><small>The whole book</small>${b.title}</span></a>`}
  ${c.next ? html`<a class="go" href="${S.u(c.next.path)}"><span><small>Chapter ${c.next.number}</small>${c.next.title}</span>${icon.next}</a>` : html`<a class="go" href="${S.u(b.path)}"><span><small>The whole book</small>${b.title}</span>${icon.next}</a>`}</div></nav>`;
  return { path: c.path, ref: `${b.code}/${c.number}`, title: `Chapter ${c.number}: ${c.title} (${b.title})`, description: `${c.intro} Videos and transcripts for Chapter ${c.number} of ${b.series}: ${b.title}.`, book: b, band, main, data: [crumbData(S, trail)] };
}

export function libraryPage(S) {
  const band = html`<div class="wrap title"><h1>Library</h1><p class="inbook">Search titles, vocabulary and every word that is spoken.</p></div>`;
  const main = html`<div class="wrap library">
  <form class="search" role="search" action="${S.u("/library/")}" method="get">
    <label class="field grow"><span>Search</span><input type="search" name="q" autocomplete="off" enterkeyhint="search" placeholder="Try 2.4, cloud or heat stress"></label>
    <label class="field"><span>Book</span><select name="book"><option value="">All books</option>${S.books.map((b) => html`<option value="${b.code}">${b.title}</option>`)}</select></label>
    <label class="field"><span>Chapter</span><select name="chapter"><option value="">All chapters</option>${S.books.map((b) => html`<optgroup label="${b.title}">${b.chapters.map((c) => html`<option value="${b.code}/${c.number}">${c.number}. ${c.title}</option>`)}</optgroup>`)}</select></label>
    <label class="tick"><input type="checkbox" name="ready" value="1"><span>Only films I can watch now</span></label>
    <noscript><p>Search needs JavaScript. All the videos are listed below.</p></noscript>
  </form>
  <p class="count" role="status" aria-live="polite">${S.lessons.length} videos</p>
  ${S.books.map((b) => html`<section class="lib-book" data-book="${b.code}" aria-labelledby="l-${b.code}"><h2 id="l-${b.code}">${b.title}</h2><ol class="rows">${b.lessons.map((L) => lessonRow(S, L))}</ol></section>`)}
  <div class="moments" hidden></div>
  <div class="none" hidden><h2>Nothing found</h2><p>Check the spelling, try a shorter word, or type the number printed in your book, such as 2.4.</p><button type="button" class="btn" data-clear>Clear the search</button></div>
  </div>`;
  return { path: "/library/", title: "Library", description: "Search every Insight video by number, title, vocabulary or the words that are spoken.", band, main, scripts: ["library.js"], bodyClass: "is-library" };
}

export function helpPage(S) {
  const band = html`<div class="wrap title"><h1>How to use this website</h1></div>`;
  const main = html`<div class="wrap prose">
  <h2>From your book to the video</h2>
  <ol><li>Open the camera on your phone and point it at the square code in your book. Hold the phone about 15 to 20 cm away.</li><li>Tap the link that appears.</li><li>Tap “Open the film”, and then press the play button in the player.</li></ol>
  <p>No camera? Type the address printed next to the code, or find the number (for example, 2.4) in the <a href="${S.u("/library/")}">library</a>.</p>
  <h2>A good way to study a video</h2>
  <ol><li>Read “Listen for”, and then press “Hide words”. Watch once and only listen.</li><li>Show the words. Watch again and follow the transcript. The line that is being spoken is marked.</li><li>Tap any time on the gold thread to hear that part again.</li><li>Read the key ideas and the words. Then answer the questions without looking back.</li></ol>
  <h2>Slow or expensive internet</h2>
  <p>The page itself is very small. The film is loaded only when you ask for it, so reading the transcript uses almost no data. In the player, open the settings and choose a lower quality to save more.</p>
  <p>Pages that you have opened once stay on your phone. You can read them again with no internet, but the films need a connection.</p>
  <h2>If the film does not play</h2>
  <ul><li>Check your connection and reload the page.</li><li>Press “YouTube” under the player to watch it there.</li><li>Some college networks block YouTube. Use mobile data, or read the transcript.</li><li>“Film coming soon” means that the film is not out yet. The transcript is complete.</li></ul>
  <h2>Making the page easier to read</h2>
  <ul><li>A− and A+ change the size of the transcript.</li><li>The round button at the top changes between light and dark.</li><li>Everything works with a keyboard and with a screen reader. The films have subtitles in the player.</li><li>You can print any page. The transcript, words and questions are printed without the buttons.</li></ul></div>`;
  return { path: "/help/", title: "How to use this website", description: "How to scan the codes in your Insight book, study with the videos and transcripts, and use less data.", band, main };
}

export function aboutPage(S) {
  const credits = S.lessons.filter((L) => L.credits.length);
  const band = html`<div class="wrap title"><h1>About, credits and privacy</h1></div>`;
  const main = html`<div class="wrap prose">
  <h2>About</h2>
  <p>This website goes with the Insight textbooks by Monika Rani. Each video in the books has its own page here, with a full transcript, key ideas, vocabulary and questions.</p>
  <p>The books and this website are published by ${S.config.publisher}. The voices in the films are AI-generated and the characters are animated.</p>
  <p>Everything here is protected. Please read the <a href="${S.u("/copyright/")}">copyright notice</a>.</p>
  ${credits.length ? html`<h2>Pictures</h2><p>The films and drawings were made for this series. These films also use photographs:</p><ul>${credits.map((L) => html`<li><a href="${S.u(L.path)}">${L.book.title}, ${L.ref}</a>: ${L.credits.filter((x) => x.startsWith("Photo of")).join("; ")}.</li>`)}</ul>` : ""}
  <h2>Typefaces</h2><p>Archivo by Omnibus-Type and Alegreya Sans by Juan Pablo del Peral, both under the SIL Open Font Licence. The word “Insight” is drawn from Source Sans by Adobe, under the same licence.</p>
  <h2>Privacy</h2>
  <p>This website has no accounts, no advertisements of its own and no tracking. It does not collect your name, your number or anything else about you.</p>
  <ul><li>The videos that you mark as done, your text size and your choice of light or dark are saved only on your own device. Clear your browser data to remove them.</li><li>Nothing is loaded from YouTube until you open a film. After that, YouTube’s own <a href="https://policies.google.com/privacy" rel="noopener">privacy policy</a> applies, and YouTube may show advertisements.</li><li>The site is hosted by GitHub, which keeps technical records such as IP addresses for security.</li></ul>
  ${S.config.contactEmail ? html`<h2>Contact</h2><p>Found a mistake? Write to <a href="mailto:${S.config.contactEmail}">${S.config.contactEmail}</a>.</p>` : ""}</div>`;
  return { path: "/about/", title: "About, credits and privacy", description: "Who makes the Insight companion website, who made the pictures and typefaces, and what happens to your data.", band, main };
}

export function copyrightPage(S) {
  const p = S.config.publisher;
  const band = html`<div class="wrap title"><h1>Copyright notice</h1><p class="inbook">© ${S.year} ${p}. All rights reserved.</p></div>`;
  const main = html`<div class="wrap prose">
  <p><b>This website, its films and the Insight books are protected by copyright, in India under the Copyright Act, 1957, and in other countries under international treaties.</b></p>
  <h2>What is protected</h2>
  <ul><li>The films, including the animation, characters, scenes, sound design and thumbnails.</li><li>The text: key ideas, word meanings, questions, answers and descriptions.</li><li>The design of this website and the books: layout, illustrations, covers, logo, the name Insight as it is used here, and the program code.</li><li>The selection and arrangement of the lessons.</li></ul>
  <h2>What you must not do without written permission</h2>
  <ul><li>Copy, download, record or save the films, or upload them anywhere else, in full or in part.</li><li>Copy the text, transcripts, pictures or design to another website, app, book, guide, set of notes, presentation or social media page.</li><li>Translate, rewrite, dub, edit or adapt any part, or make a product that imitates our films, characters, pages or design.</li><li>Sell, rent or give away any part, or use it in paid classes or coaching material.</li><li>Collect the content with software, or use it to train or test artificial intelligence.</li><li>Remove or hide the name of ${p}, the author or this notice.</li></ul>
  <h2>What you may do</h2>
  <ul><li>Watch the films here or on our YouTube channel, and read the pages.</li><li>Print a page for your own study.</li><li>Share the link to a page. Teachers may open the pages and play the films in class from this website or from our channel.</li></ul>
  <h2>If someone copies our work</h2>
  <p>${p} may ask for the copied material to be removed from websites, YouTube and app stores, and may take legal action. Under the Copyright Act, 1957, infringement can lead to an injunction, damages, a fine and imprisonment.</p>
  <h2>Permission</h2>
  <p>Ask ${p} in writing before you use anything. Permission is given only in writing.${S.config.contactEmail ? html` Write to <a href="mailto:${S.config.contactEmail}">${S.config.contactEmail}</a>.` : ""}</p>
  <h2>Material from other owners</h2>
  <p>Some recordings, transcripts, photographs and typefaces belong to other owners and are used under permission or licence. They stay the property of those owners, and the same rules apply: you may not take them from here. Photographs and typefaces are listed under <a href="${S.u("/about/")}">credits</a>.</p></div>`;
  return { path: "/copyright/", title: "Copyright notice", description: `© ${S.year} ${p}. All rights reserved. What is protected on this website and what you may and may not do.`, band, main };
}

export function notFoundPage(S) {
  const band = html`<div class="wrap title"><h1>This page is not here</h1><p class="inbook">The address may have a small mistake in it.</p></div>`;
  const main = html`<div class="wrap prose"><p class="guess" data-guess hidden></p><p>If you typed the address from your book, check the numbers. The address of Video 2.4 ends with <b>2-4</b>. You can also find the video here:</p></div>
  <div class="wrap shelves">${S.books.map((b) => html`<section class="shelf plain" data-book="${b.code}" aria-labelledby="n-${b.code}"><div class="shelf-head"><p class="kicker">${b.level}</p><h2 id="n-${b.code}"><a href="${S.u(b.path)}">${b.title}</a></h2></div><div class="shelf-reels">${b.chapters.map((c) => html`<div class="reel"><h3>Chapter ${c.number}: ${c.title}</h3>${knots(S, c.lessons)}</div>`)}</div></section>`)}</div>`;
  return { path: "/404.html", title: "Page not found", description: "This page does not exist.", band, main, robots: "noindex", scripts: ["missing.js"] };
}

export function offlinePage(S) {
  const band = html`<div class="wrap title"><h1>You are offline</h1><p class="inbook">This page has not been opened on this device before.</p></div>`;
  const main = html`<div class="wrap prose"><p>Connect to the internet and try again. Pages that you have already opened still work without a connection:</p><ul data-saved><li>Looking for saved pages …</li></ul><p><button type="button" class="btn" data-retry>Try again</button></p></div>`;
  return { path: "/offline/", title: "You are offline", description: "You are offline.", band, main, robots: "noindex", scripts: ["missing.js"] };
}
