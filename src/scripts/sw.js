// Saves the pages a student has opened, so that the text can be read again without internet.
// Pages: newest version first, saved copy if the network fails or is very slow. Named files (with a hash) never change, so the saved copy is used first.
const V = "BUILD_ID", BASE = "BASE_PATH", PAGES = "insight-pages-1", FILES = "insight-files-1", KEEP = 150;
const FIRST = [BASE + "/", BASE + "/library/", BASE + "/offline/"], CORE = CORE_FILES;
addEventListener("install", (e) => e.waitUntil((async () => {
  const p = await caches.open(PAGES), f = await caches.open(FILES);
  await Promise.all([...FIRST.map((u) => fetch(u, { cache: "no-cache" }).then((r) => r.ok && p.put(u, r)).catch(() => {})), ...CORE.map(async (u) => (await f.match(u)) || f.add(u).catch(() => {}))]);
  skipWaiting();
})()));
addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("insight-") && k !== PAGES && k !== FILES) await caches.delete(k);
  await clients.claim();
})()));
addEventListener("message", (e) => e.waitUntil((async () => {
  const { page: u, files = [] } = e.data || {}; if (!u || !e.source?.url?.startsWith(location.origin + BASE + "/")) return;
  const p = await caches.open(PAGES), f = await caches.open(FILES), r = await fetch(u).catch(() => null);
  if (r?.ok && !r.redirected) await p.put(u, r);
  await Promise.all(files.slice(0, 40).map(async (x) => (await f.match(x)) || f.add(x).catch(() => {})));
})()));
const trim = async (c) => { const k = await c.keys(); for (const r of k.slice(0, Math.max(0, k.length - KEEP))) await c.delete(r); };
addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || !u.pathname.startsWith(BASE + "/")) return;
  if (r.mode === "navigate") return e.respondWith(page(e, u));
  if (u.pathname.startsWith(BASE + "/a/")) e.respondWith((async () => {
    const c = await caches.open(FILES), hit = await c.match(r, { ignoreVary: true }); if (hit) return hit;
    const res = await fetch(r); if (res.ok) e.waitUntil(c.put(r, res.clone()).then(() => trim(c))); return res;
  })());
});
async function page(e, u) {
  const c = await caches.open(PAGES), key = u.pathname, net = fetch(e.request).then((res) => { if (res.ok && !res.redirected) { const copy = res.clone(); e.waitUntil(c.put(key, copy).then(() => trim(c))); } return res; });
  e.waitUntil(net.catch(() => {}));
  const old = await c.match(key);
  try { return await (old ? Promise.race([net, new Promise((_, no) => setTimeout(no, 3500))]) : net); }
  catch { return old || (await c.match(BASE + "/offline/")) || Response.error(); }
}
