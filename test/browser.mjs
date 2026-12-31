// Opens the built website in a real Chrome and tests it. Run "npm install" once, start "npm run serve", then: npm run test:browser
// One group only: npm run test:browser -- layout     Groups: layout, access, limits, use
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import puppeteer from "puppeteer-core";
import { loadSite } from "../tools/lib/content.mjs";
const site = loadSite(), HOST = (process.env.HOST || "http://localhost:4173") + site.base, only = process.argv[2];
const chrome = process.env.CHROME_PATH || (process.platform === "darwin" ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : "/usr/bin/google-chrome");
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let failed = 0;
const is = (ok, name, more = "") => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !more ? "" : ": " + (typeof more === "string" ? more : JSON.stringify(more))}`); };
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ["--mute-audio"] });
const open = async (path, { w = 390, h = 844, dark = false, js = true, before } = {}) => {
  const c = await browser.createBrowserContext(), p = await c.newPage(); p.errors = []; p.on("pageerror", (e) => p.errors.push(String(e))); p.on("console", (m) => m.type() === "error" && p.errors.push(m.text()));
  await p.setViewport({ width: w, height: h, isMobile: w < 700, hasTouch: w < 700 }); await p.setJavaScriptEnabled(js); await p.emulateMediaFeatures([{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "prefers-reduced-motion", value: "reduce" }]);
  if (before) await before(p); await p.goto(HOST + path, { waitUntil: "load" }); await wait(150); p.done = () => c.close(); return p;
};
const ready = site.lessons.find((L) => L.ready), soon = site.lessons.find((L) => !L.ready), long = site.lessons.reduce((a, b) => b.duration > a.duration ? b : a);
const kinds = ["/", "/library/", "/help/", "/about/", "/copyright/", "/404.html", "/offline/", site.books[0].path, site.books.at(-1).chapters[0].path, ready.path, soon.path];
const group = async (name, fn) => { if (!only || only === name) await fn(); };

await group("layout", async () => {
  await Promise.all([320, 360, 768, 1024, 1440].map(async (w) => {
    const p = await open("/", { w }); const wide = [];
    for (const u of [...kinds, ...(w === 320 ? site.lessons.map((L) => L.path) : [])]) { await p.goto(HOST + u, { waitUntil: "domcontentloaded" }); const o = await p.evaluate(() => { const d = document.documentElement, x = [...document.querySelectorAll("main *, header *, footer *")].filter((e) => !e.closest("svg,.vh") && e.getBoundingClientRect().right > d.clientWidth + 1 && e.getClientRects().length).slice(0, 2).map((e) => e.tagName + "." + e.className); return x.length ? x : null; }); if (o) wide.push([u, o]); }
    is(!wide.length, `nothing is cut off at ${w} px`, wide); await p.done();
  }));
});
await group("access", async () => {
  const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
  await Promise.all([[390, false], [390, true], [1280, false], [1280, true]].map(async ([w, dark]) => {
    const out = [], p = await open("/", { w, dark }); await p.setBypassCSP(true);
    for (const u of kinds) { await p.goto(HOST + u, { waitUntil: "load" }); await p.evaluate(axe); const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] })).violations.map((x) => `${x.id} (${x.nodes.length}) ${x.nodes[0].target} ${x.nodes[0].any[0]?.message || ""}`)); if (v.length) out.push([u, v]); }
    is(!out.length, `accessibility rules, ${w} px, ${dark ? "dark" : "light"}`, out); await p.done();
  }));
});
await group("limits", async () => {
  await Promise.all([
    (async () => { const p = await open(ready.path, { js: false }); const s = await p.evaluate(() => [document.querySelector(".lines").innerText.length, document.querySelector(".cue-btn").href, getComputedStyle(document.querySelector(".reader")).display]); is(s[0] > 200 && s[1].includes("youtube.com/watch") && s[2] === "none", "without JavaScript: transcript and YouTube link work", s); await p.done(); })(),
    (async () => { const p = await open(ready.path, { before: async (p) => { await p.setRequestInterception(true); p.on("request", (r) => /youtube|ytimg|google/.test(r.url()) ? r.abort() : r.continue()); } }); await p.click(".cue-btn"); await wait(2500); const t = await p.evaluate(() => [document.querySelector(".fail")?.innerText || "none", document.querySelector(".fail a")?.href, document.querySelector(".lines").innerText.length > 200, document.querySelector("[data-hint]").textContent]); is(t[0].includes("block") && t[1]?.includes("watch?v=") && t[2], "YouTube blocked: a clear message, a link and the transcript", t); await p.done(); })(),
    (async () => { const p = await open(long.path); await p.evaluate(() => navigator.serviceWorker.ready); await wait(1500); await p.setOfflineMode(true); const sw = await p.browserContext().waitForTarget((t) => t.type() === "service_worker", { timeout: 5000 }); const s = await sw.createCDPSession(); await s.send("Network.enable"); await s.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
      await p.reload({ waitUntil: "load" }); const a = await p.$eval("h1", (e) => e.textContent), font = await p.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === "loaded").length; });
      is(a === long.title && font >= 2, "offline: a page that was opened before still works", [a, font]); await p.click(".load.cue-btn, .cue").catch(() => {}); await wait(300); if (long.ready) is((await p.$eval(".fail", (e) => e.innerText).catch(() => "")).includes("offline"), "offline: the player explains why it cannot open");
      await p.goto(HOST + soon.path, { waitUntil: "load" }).catch(() => {}); { await wait(300); const t = await p.$eval("h1", (e) => e.textContent).catch((e) => "none " + e.message); is(t === "You are offline", "offline: a new page shows the offline page", [t, p.url()]); }; await wait(300); is((await p.$$eval("[data-saved] a", (e) => e.length).catch(() => 0)) >= 2, "offline: saved pages are listed"); await p.done(); })(),
    (async () => { const p = await open(ready.path, { before: async (p) => { const c = await p.createCDPSession(); await c.send("Network.enable"); await c.send("Network.emulateNetworkConditions", { offline: false, latency: 800, downloadThroughput: 50 * 1024 / 8, uploadThroughput: 20 * 1024 / 8 }); await p.evaluateOnNewDocument(() => { new PerformanceObserver((l) => { window.fcp ||= l.getEntries().find((e) => e.name === "first-contentful-paint")?.startTime; }).observe({ type: "paint", buffered: true }); window.cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.cls += e.value; }).observe({ type: "layout-shift", buffered: true }); }); } }); const [f, c] = await p.evaluate(() => [Math.round(window.fcp), Math.round(window.cls * 1000) / 1000]); is(f < 6000 && c < .05, `2G speed (50 kbit/s): text appears after ${(f / 1000).toFixed(1)} s, layout movement ${c}`); await p.done(); })(),
  ]);
});
await group("use", async () => {
  const p = await open(ready.path, { w: 1280 });
  await p.keyboard.press("Tab"); is(await p.evaluate(() => document.activeElement.className === "skip"), "keyboard: the first Tab is the skip link"); await p.keyboard.press("Enter"); is(await p.evaluate(() => document.activeElement.id === "main"), "keyboard: the skip link goes to the content");
  const stops = await p.evaluate(() => [...document.querySelectorAll("a[href],button:not([disabled]),summary,input,select")].filter((e) => e.offsetParent && e.tabIndex >= 0 && !e.closest("details:not([open]) > :not(summary)")).filter((e) => !(e.innerText.trim() || e.getAttribute("aria-label") || e.querySelector("[aria-label]"))).map((e) => e.outerHTML.slice(0, 80))); is(!stops.length, "keyboard: every stop has a name", stops);
  const s0 = await p.$eval(".lines", (e) => getComputedStyle(e).fontSize); await p.click('[data-size="1"]'); const s1 = await p.$eval(".lines", (e) => getComputedStyle(e).fontSize); is(parseFloat(s1) > parseFloat(s0), "larger text");
  await p.click("[data-hide]"); is(await p.$eval(".lines", (e) => e.hidden), "hide the words"); await p.click("[data-hide]");
  await p.click("[data-theme-toggle]"); is(await p.evaluate(() => document.documentElement.dataset.theme === "dark"), "dark mode button"); await p.click("[data-done]"); await p.reload({ waitUntil: "load" });
  is(await p.evaluate(() => document.documentElement.dataset.theme === "dark" && document.querySelector("[data-done]").getAttribute("aria-pressed") === "true"), "choices are remembered"); is((await p.$eval(".lines", (e) => getComputedStyle(e).fontSize)) === s1, "text size is remembered");
  await p.goto(HOST + "/", { waitUntil: "load" }); is(await p.evaluate((id) => document.querySelector(`.knot[data-lesson="${id}"]`).classList.contains("is-done") && !document.querySelector("[data-continue]").hidden, ready.id), "home shows finished videos and the last one");
  const search = async (q, check, name) => { await p.goto(`${HOST}/library/?${q}`, { waitUntil: "load" }); await wait(300); for (let i = 0, a = ""; i < 20; i++) { const b = await p.$eval(".count", (e) => e.textContent); if (b === a && !b.startsWith("Searching") && i > 2) break; a = b; await wait(300); } const r = await p.evaluate(() => ({ rows: [...document.querySelectorAll(".rows>li:not([hidden])")].map((e) => e.dataset.lesson), said: document.querySelectorAll(".moments:not([hidden]) li").length, count: document.querySelector(".count").textContent, none: !document.querySelector(".none").hidden })); is(check(r), name, r); };
  await search("q=2.4", (r) => r.rows.length === site.lessons.filter((L) => L.number === "2.4").length, "search by number"); await search("q=2-4&book=ls3", (r) => r.rows.join() === "ls3/2-4", "search by typed address number and book"); await search("q=heat+stress", (r) => r.rows.includes("ls2/3-1") && r.said > 0, "search finds titles and spoken words"); await search("q=zzzz", (r) => r.none && !r.rows.length, "search with no result"); await search("ready=1", (r) => r.rows.length === site.lessons.filter((L) => L.ready).length, "only films that are ready");
  await p.goto(`${HOST}/LS3/2.4`, { waitUntil: "load" }); await wait(400); is((await p.$eval("[data-guess]", (e) => e.innerText)).includes("2.4"), "wrong address: suggests the right page", await p.$eval("[data-guess]", (e) => e.innerText));
  is(!p.errors.filter((e) => !/404/.test(e)).length, "no errors in the console", p.errors); await p.done();
});
await browser.close(); console.log(failed ? `${failed} tests failed` : "All browser tests passed"); process.exit(failed ? 1 : 0);
