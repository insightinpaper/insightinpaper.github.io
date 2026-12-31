// Search and filters. The list is already in the page, so this only shows, hides and looks inside the transcripts.
(() => {
  const { $, $$, base } = window.insight, form = $("form.search"), rows = $$(".rows > li"), count = $(".count"), none = $(".none"), moments = $(".moments");
  const plain = (s) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f’']/g, "");
  let index = null, trouble = false; const spoken = {};
  const load = (f) => fetch(f).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const getIndex = async () => index ||= Object.fromEntries((await load(ASSET_SEARCH)).map((x) => [x.id, { ...x, text: plain(x.text) }]));
  const getSpoken = (b) => spoken[b] ||= load(ASSET_SPOKEN[b]).catch((e) => { delete spoken[b]; throw e; });
  const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  let turn = 0;

  async function run() {
    const mine = ++turn, f = new FormData(form), q = (f.get("q") || "").trim(), book = f.get("book"), chapter = f.get("chapter"), only = f.get("ready");
    const p = new URLSearchParams(); for (const [k, v] of f) if (v) p.set(k, v); history.replaceState(null, "", location.pathname + (String(p) ? "?" + p : ""));
    const terms = plain(q).split(/[\s,]+/).filter(Boolean).map((t) => t.replace(/^(\d+)-(\d+)$/, "$1.$2"));
    trouble = false;
    const words = terms.filter((t) => t.length > 2 && !/^\d+\.\d*$/.test(t)), deep = words.length && words.length === terms.length, inside = Object.keys(ASSET_SPOKEN).filter((b) => !book || b === book);
    const slow = setTimeout(() => { if (mine === turn) count.textContent = "Searching …"; }, 120);
    if (deep) inside.forEach((b) => getSpoken(b).catch(() => {}));
    try { await getIndex(); } catch { trouble = true; }
    if (mine !== turn) return;
    let shown = 0; $(".library").classList.toggle("filtered", Boolean(String(p)));
    for (const li of rows) {
      const id = li.dataset.lesson, x = index?.[id];
      const fits = (!book || id.startsWith(book + "/")) && (!chapter || id.startsWith(chapter + "-")) && (!only || !$("em", li));
      const text = x ? x.text : plain(li.textContent);
      const hit = fits && terms.every((t) => /^\d+(\.\d*)?$/.test(t) && terms.length === 1 ? (x?.n || "").startsWith(t) || (!t.includes(".") && text.includes(" " + t)) : text.includes(" " + t));
      li.hidden = !hit; shown += hit;
    }
    $$(".lib-book").forEach((s) => { s.hidden = !$$(".rows > li:not([hidden])", s).length; });
    moments.hidden = true; let said = 0;
    if (deep) {
      const found = [];
      for (const b of inside) {
        try { for (const [id, at, name, line] of await getSpoken(b)) { if (chapter && !id.startsWith(chapter + "-")) continue; if (only && !index?.[id]?.r) continue; const l = " " + plain(line); if (words.every((w) => l.includes(" " + w))) found.push([id, at, name, line]); } } catch { trouble = true; }
        if (mine !== turn) return;
      }
      said = found.length;
      if (said) {
        const re = new RegExp("(" + words.map((w) => "\\b" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\w*").join("|") + ")", "gi");
        moments.innerHTML = `<h2>Said in the films</h2><ul>${found.slice(0, 8).map(([id, at, name, line]) => { const m = line.search(re), a = Math.max(0, line.lastIndexOf(" ", Math.max(0, m - 70))), cut = (a ? "… " : "") + (line.length > a + 210 ? line.slice(a, a + 210).replace(/\s\S*$/, " …") : line.slice(a)).trim(); return `<li><a href="${base}/${id}/#${at}"><small>${esc(name)}</small>${esc(cut).replace(re, "<mark>$1</mark>")}</a></li>`; }).join("")}</ul>${said > 8 ? `<p class="lead">And ${said - 8} more. Add another word to find fewer.</p>` : ""}`;
        moments.hidden = false;
      }
    }
    clearTimeout(slow);
    none.hidden = Boolean(shown || said);
    count.textContent = `${shown} ${shown === 1 ? "video" : "videos"}${said ? ` and ${said} ${said === 1 ? "place" : "places"} in the transcripts` : ""}${trouble ? ". The full search could not load, so only titles were searched. Check your connection." : ""}`;
  }
  const bookOf = () => { const b = form.book.value; $$("optgroup", form.chapter).forEach((g, i) => { g.hidden = g.disabled = Boolean(b) && i !== form.book.selectedIndex - 1; }); if (b && form.chapter.value && !form.chapter.value.startsWith(b + "/")) form.chapter.value = ""; };
  const start = new URLSearchParams(location.search);
  for (const k of ["q", "book", "chapter"]) if (start.get(k)) form[k].value = start.get(k);
  form.ready.checked = start.has("ready");
  let wait; form.addEventListener("input", (e) => { if (e.target === form.book) bookOf(); clearTimeout(wait); wait = setTimeout(run, e.target.name === "q" ? 180 : 0); });
  form.addEventListener("submit", (e) => { e.preventDefault(); run(); form.q.blur(); });
  $("[data-clear]").addEventListener("click", () => { form.reset(); bookOf(); run(); form.q.focus(); });
  bookOf(); if (String(start)) run();
})();
