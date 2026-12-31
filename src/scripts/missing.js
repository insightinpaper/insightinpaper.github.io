// 404 page: suggests the right page when an address was typed with a small mistake. Offline page: lists saved pages.
(() => {
  const { $, base } = window.insight, guess = $("[data-guess]"), saved = $("[data-saved]");
  if (guess) {
    const m = decodeURIComponent(location.pathname).slice(base.length).toLowerCase().match(/^\/?([a-z][a-z0-9]*?)[\/\s_-]*(\d+)\s*[-._\/ ]\s*(\d+)\D*$/);
    if (m) fetch(ASSET_SEARCH).then((r) => r.json()).then((all) => {
      const x = all.find((y) => y.id === `${m[1]}/${m[2]}-${m[3]}`); if (!x) return;
      const a = document.createElement("a"); a.href = `${base}/${x.id}/`; a.textContent = x.name; guess.append("Were you looking for ", a, "?"); guess.hidden = false;
    }).catch(() => {});
  }
  if (saved) {
    $("[data-retry]").addEventListener("click", () => location.reload());
    addEventListener("online", () => location.reload());
    (async () => {
      const out = [];
      if ("caches" in window) for (const k of await caches.keys()) if (k.startsWith("insight-pages")) for (const r of await (await caches.open(k)).keys()) {
        const res = await (await caches.open(k)).match(r), t = (await res.text()).match(/<title>(.*?)<\/title>/)?.[1]; const p = new URL(r.url).pathname;
        if (t && p !== base + "/offline/") out.push([p, new DOMParser().parseFromString(t, "text/html").body.textContent.replace(/ \| Insight$/, "")]);
      }
      saved.replaceChildren(...(out.length ? out : [[base + "/", "Home"]]).map(([p, t]) => { const li = document.createElement("li"), a = document.createElement("a"); a.href = p; a.textContent = t; li.append(a); return li; }));
    })();
  }
})();
