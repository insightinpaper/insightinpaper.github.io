// The lesson page: loads the YouTube player on request, and keeps the transcript in step with it.
(() => {
  const { $, $$, store, toast, setDone } = window.insight, root = document.documentElement;
  const box = $("#player"), id = box?.dataset.video, stage = $(".stage"), hint = $("[data-hint]"), cue = $(".cue-btn"), lines = $(".lines");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  // Reading tools work with or without a film
  $(".reader").hidden = false;
  const sizes = [1.0625, 1.1875, 1.375, 1.625, 1.9];
  let size = sizes.indexOf(Number(store.get("size", 1.1875))); if (size < 0) size = 1;
  const resize = (by) => {
    size = Math.min(sizes.length - 1, Math.max(0, size + by)); root.style.setProperty("--read", sizes[size] + "rem"); store.set("size", sizes[size]);
    $$("[data-size]").forEach((b) => { b.disabled = b.dataset.size < 0 ? size === 0 : size === sizes.length - 1; });
  };
  $$("[data-size]").forEach((b) => b.addEventListener("click", () => resize(Number(b.dataset.size)))); resize(0);
  const hide = $("[data-hide]"), covered = $(".covered");
  hide.addEventListener("click", () => { const on = !lines.hidden; lines.hidden = on; covered.hidden = !on; hide.setAttribute("aria-pressed", String(on)); hide.textContent = on ? "Show words" : "Hide words"; });
  const reveal = () => { if (lines.hidden) hide.click(); };

  if (!id) return;

  const spans = $$("span[data-t]", lines).map((el) => ({ el, t: Number(el.dataset.t), para: el.closest(".para") })), paras = $$(".para", lines);
  let player = null, ready = false, begun = false, state = -1, frame = null, tick = 0, guard = 0, now = -1, touched = 0, api = null, run = 0;
  const say = (text) => { cue.hidden = true; hint.textContent = text; hint.hidden = false; };
  const watchUrl = (t) => `https://www.youtube.com/watch?v=${id}${t ? `&t=${Math.floor(t)}s` : ""}`;

  function fail(title, text, start = 0) {
    clearTimeout(guard); $(".fail", box)?.remove();
    const f = document.createElement("div"); f.className = "fail"; f.setAttribute("role", "alert");
    f.innerHTML = '<b></b><span></span><div><button type="button" class="btn">Try again</button><a class="btn" rel="noopener">Watch on YouTube</a></div>';
    f.children[0].textContent = title; f.children[1].textContent = text; $("a", f).href = watchUrl(start);
    $("button", f).addEventListener("click", () => load(start)); $(".screen", box).append(f); say("The transcript below still works.");
  }
  const loadApi = () => api ||= new Promise((yes, no) => {
    if (window.YT?.Player) return yes(window.YT);
    window.onYouTubeIframeAPIReady = () => yes(window.YT);
    const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = () => { api = null; no(new Error("api")); }; document.head.append(s);
  });

  // YouTube counts a view only when its own play button starts the film, so this never presses play for the student.
  function load(start = 0) {
    const mine = ++run;
    clearInterval(tick); clearTimeout(guard); ready = begun = false; state = -1; player = null;
    const screen = $(".screen", box); screen.replaceChildren();
    if (!navigator.onLine) return fail("You are offline", "The film needs the internet. The transcript works without it.", start);
    const w = document.createElement("p"); w.className = "wait"; w.textContent = "Loading the film …"; screen.append(w); say("Loading the film …");
    frame = document.createElement("iframe");
    frame.title = `YouTube player: ${box.dataset.title}`; frame.allow = "accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"; frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = `https://www.youtube.com/embed/${id}?enablejsapi=1&playsinline=1&rel=0&hl=en&origin=${encodeURIComponent(location.origin)}${start ? `&start=${Math.floor(start)}` : ""}`;
    screen.append(frame); stage.classList.add("live");
    const ask = start ? `Press play. The film starts at ${clock(start)}.` : "Press play in the player to start.";
    frame.addEventListener("load", () => { if (mine === run) w.remove(); });
    guard = setTimeout(() => { if (!ready && mine === run) fail("The film is taking too long", "Your internet may be slow, or this network may block YouTube. The transcript is complete.", start); }, 20000);
    loadApi().then((YT) => {
      if (mine !== run) return;
      player = new YT.Player(frame, { events: {
        onReady: () => { if (mine !== run) return; ready = true; clearTimeout(guard); $("[data-follow]").hidden = false; if (!begun) say(ask); },
        onStateChange: (e) => { if (mine === run) change(e.data); },
        onError: (e) => { if (mine === run) fail("This film cannot play here", e.data === 100 ? "It may have been moved. Try it on YouTube, or read the transcript." : "Try it on YouTube, or read the transcript.", start); },
      } });
    }).catch(() => { if (mine !== run) return; if (navigator.onLine) fail("YouTube did not open", "This network may block it. Try mobile data, or read the transcript.", start); else fail("You are offline", "The film needs the internet. The transcript works without it.", start); });
  }
  function change(s) {
    state = s; clearInterval(tick);
    if (s === 1) { begun = true; say("Tap a time in the transcript to jump there."); tick = setInterval(sync, 250); }
    if (s === 0) { setDone(true, "Finished. Marked as done on this device"); mark(-1); }
    if (s !== 1 && s !== 0) sync();
  }

  // Following the film
  const follow = $("[data-follow]"); let following = store.get("follow", true); follow.setAttribute("aria-pressed", String(following));
  follow.addEventListener("click", () => { following = !following; touched = 0; store.set("follow", following); follow.setAttribute("aria-pressed", String(following)); if (following) { reveal(); if (now >= 0) show(spans[now].el, true); } });
  for (const e of ["wheel", "touchmove", "keydown"]) addEventListener(e, () => { touched = Date.now(); }, { passive: true });
  const seen = (r, top) => r.bottom > top && r.top < innerHeight;
  function show(el, force) {
    const live = innerWidth < 1000 && matchMedia("(min-height: 481px)").matches, top = live ? $(".player").getBoundingClientRect().bottom : 0, r = el.getBoundingClientRect(), room = innerHeight - top;
    if (!force && (Date.now() - touched < 4000 || !seen(lines.getBoundingClientRect(), top))) return;
    if (r.top < top + 12 || r.bottom > top + room * .8) scrollTo({ top: scrollY + r.top - top - room * .25, behavior: calm.matches ? "auto" : "smooth" });
  }
  function mark(i) {
    if (i === now) return;
    if (now >= 0) spans[now].el.classList.remove("now");
    const was = now >= 0 ? spans[now].para : null, p = i >= 0 ? spans[i].para : null; now = i;
    if (i >= 0) spans[i].el.classList.add("now");
    if (p !== was) { const k = paras.indexOf(p); paras.forEach((x, j) => { x.classList.toggle("on", j === k); x.classList.toggle("past", j < k); }); }
    if (i >= 0 && following && !lines.hidden) show(spans[i].el);
  }
  function sync() {
    const t = player?.getCurrentTime?.(); if (typeof t !== "number" || !begun) return;
    let a = 0, b = spans.length; while (a < b) { const m = (a + b) >> 1; if (spans[m].t <= t + .15) a = m + 1; else b = m; }
    mark(a - 1);
  }

  $$(".load", box).forEach((a) => a.addEventListener("click", (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); load(fromHash()); frame?.focus(); }));
  $$("a[data-t]").forEach((a) => a.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    reveal(); const t = Number(a.dataset.t);
    if (begun && player?.seekTo) { e.preventDefault(); history.replaceState(null, "", a.hash); touched = 0; player.seekTo(t, true); if (state === 2) player.playVideo(); return; }
    load(t);
  }));
  $$("a.term").forEach((a) => a.addEventListener("click", () => { touched = Date.now(); }));
  function fromHash() { const el = location.hash ? document.getElementById(location.hash.slice(1)) : null, a = el?.matches(".para") ? $("a[data-t]", el) : null; return a ? Number(a.dataset.t) : 0; }
  addEventListener("online", () => { if ($(".fail", box)) toast("You are online again. Press “Try again”."); });
})();
