// Runs on every page: light and dark, share buttons, finished videos, saved pages.
(() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement, base = document.body.dataset.base;
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem("insight:" + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem("insight:" + k, JSON.stringify(v)); } catch { /* private mode: nothing is saved */ } },
  };
  let timer;
  const toast = (text) => { const t = $(".toast"); t.textContent = text; t.classList.add("show"); clearTimeout(timer); timer = setTimeout(() => t.classList.remove("show"), 2600); };

  const tb = $("[data-theme-toggle]");
  tb.hidden = false;
  tb.addEventListener("click", () => {
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("insight:theme", root.dataset.theme); } catch { /* not saved */ }
  });

  // Finished videos
  const done = store.get("done", {});
  const paint = () => $$("li.row[data-lesson], .knot[data-lesson]").forEach((el) => {
    const yes = Boolean(done[el.dataset.lesson]); el.classList.toggle("is-done", yes);
    let n = $(".done-note", el);
    if (yes && !n) { n = document.createElement("span"); n.className = "vh done-note"; n.textContent = " (done)"; (el.matches("a") ? el : $("a", el)).append(n); }
    if (!yes && n) n.remove();
  });
  const lesson = $("article[data-lesson]"), db = $("[data-done]");
  const setDone = (yes, say) => {
    const id = lesson.dataset.lesson; if (yes) done[id] = 1; else delete done[id];
    store.set("done", done); db.setAttribute("aria-pressed", String(yes)); $("span", db).textContent = yes ? "Done" : "Mark as done"; paint(); if (say) toast(say);
  };
  if (lesson) {
    db.hidden = false; setDone(Boolean(done[lesson.dataset.lesson]));
    db.addEventListener("click", () => { const y = db.getAttribute("aria-pressed") !== "true"; setDone(y, y ? "Marked as done on this device" : "No longer marked as done"); });
    store.set("last", { path: location.pathname, name: lesson.dataset.ref, title: $("h1").textContent });
  } else paint();
  const again = $("[data-continue]"), last = store.get("last");
  if (again && last?.path) { const a = document.createElement("a"); a.href = last.path; a.textContent = `${last.name}: ${last.title}`; again.append("Last time you opened ", a); again.hidden = false; }

  // Share and copy
  const address = () => ($('link[rel="canonical"]')?.href || location.href.split("#")[0]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(address()); toast("Link copied"); }
    catch { const i = document.createElement("input"); i.value = address(); document.body.append(i); i.select(); const ok = document.execCommand("copy"); i.remove(); toast(ok ? "Link copied" : "Copy the address from the top of your browser"); }
  };
  const cb = $("[data-copy]"), sb = $("[data-share]");
  if (cb) { cb.hidden = false; cb.addEventListener("click", copy); }
  if (sb && navigator.share) { sb.hidden = false; sb.addEventListener("click", () => navigator.share({ title: document.title, url: address() }).catch(() => {})); }

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) addEventListener("load", () => navigator.serviceWorker.register(base + "/sw.js", { scope: base + "/" }).then(() => navigator.serviceWorker.ready).then((r) => {
    // The first page a student opens is loaded before the saver is running, so ask for it to be saved now.
    if (!navigator.serviceWorker.controller) r.active?.postMessage({ page: location.pathname, files: performance.getEntriesByType("resource").map((x) => x.name).filter((x) => x.startsWith(location.origin + base + "/a/")) });
  }).catch(() => {}));
  window.insight = { $, $$, store, toast, setDone, base };
})();
