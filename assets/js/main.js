/*
  PINK ROOM: site interactions
  Plain JavaScript, no dependencies. Each block below is one feature.
  Content (projects, team, clock cities) lives in data.js.
*/
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const P = window.PR_PROJECTS || [];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const page = document.body.dataset.page;
  const pad2 = n => String(n).padStart(2, "0");
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const small = src => src.replace(/\.(jpg|webp)$/, "-sm.webp"); // the 800 px copy of every photo
  // <img> that lets phones and small tiles load the 800 px copy
  const pic = (src, alt, sizes, cls = "") => `<img${cls ? ` class="${cls}"` : ""} src="${esc(src)}" srcset="${esc(small(src))} 800w, ${esc(src)} 1600w" sizes="${sizes}" alt="${esc(alt)}" loading="lazy">`;
  const isClip = src => src.endsWith(".mp4");
  const isYoutube = src => src.startsWith("https://youtu.be/");
  const photosOf = p => p.story ? p.story.flatMap(s => s.photos).filter(src => !isClip(src) && !isYoutube(src)) : p.gallery || [];
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const session = { // forgotten when the tab closes
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------- Film player (showreel and project films) ----------
     Runs muted in a loop. The first click turns the sound on while it runs on, after that every click is play / pause.
     `box` holds a <video>, a [data-reel-play] button and its [data-reel-state] label. */
  let loud = null; // the video that has the sound; starting another one pauses it
  const filmPlayer = (box, name) => {
    const video = $("video", box), btn = $("[data-reel-play]", box), state = $("[data-reel-state]", box);
    if (!video || !btn || !state) return;
    // the small label in the corner only offers the sound; pause and play work by click, without a button
    const showState = () => {
      const txt = !box.classList.contains("has-sound") ? "Sound on" : video.paused ? "Play" : "Pause";
      state.textContent = txt === "Sound on" ? txt : "";
      btn.setAttribute("aria-label", `${name}: ${txt.toLowerCase()}`);
    };
    btn.addEventListener("click", () => {
      if (!box.classList.contains("has-sound")) {
        box.classList.add("has-sound");
        video.muted = false;
      } else if (!video.paused) { video.pause(); return; }
      if (loud && loud !== video) loud.pause();
      loud = video;
      video.play().catch(() => {});
      showState();
    });
    video.addEventListener("play", showState);
    video.addEventListener("pause", showState);
    if (video.poster) {
      const poster = new Image();
      poster.className = "reel__poster"; poster.alt = ""; poster.src = video.poster;
      video.before(poster); video.removeAttribute("poster");
      box.classList.add("has-poster");
      video.addEventListener("playing", () => box.classList.add("has-started"), { once: true });
    }
    showState();
  };

  /* ---------- Loader ----------
     Half a second on every visit to the home page, then it fades out. Not when coming back from our own pages. */
  const nav = performance.getEntriesByType("navigation")[0]?.type;
  const inside = nav !== "reload" && (nav === "back_forward" || session.get("pr-project") === "1" || document.referrer.startsWith(location.origin + "/"));
  const loader = $(".loader");
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const finishLoad = () => {
    if (loader) { loader.classList.add("is-done"); setTimeout(() => loader.remove(), 800); } // 800 ms: its fade in style.css
    document.body.classList.add("is-loaded");
  };
  if (loader && !inside && !reduce) {
    requestAnimationFrame(() => Promise.all([wait(500), Promise.race([document.fonts.ready, wait(1500)])]).then(finishLoad));
  } else {
    loader && loader.remove();
    requestAnimationFrame(finishLoad);
  }

  /* ---------- Loading ahead ---------- */
  const warm = src => { if (src && !navigator.connection?.saveData) new Image().src = src; };
  const idle = window.requestIdleCallback || (run => setTimeout(run, 300));
  // films further down load one screen before they are needed
  const filmIo = new IntersectionObserver(es => es.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) { target.preload = "auto"; filmIo.unobserve(target); }
  }), { rootMargin: "100% 0px" });
  const loadAhead = () => { if (!reduce) $$('video[preload="none"]').forEach(v => filmIo.observe(v)); };

  /* ---------- Cursor: a dot that glides after the mouse and opens into a ring over links ----------
     Only `transform` and `opacity` change (see style.css), so the browser never has to lay out the page for it.
     The glide is measured in time, not in frames: it feels the same at 60 and 120 Hz and after a slow frame. */
  if (fine) {
    const GLIDE = 40; // ms, higher = softer and slower
    const cur = document.createElement("div"), mouse = { x: 0, y: 0 }, dot = { x: 0, y: 0 };
    let last = 0; // time of the previous frame, 0 = standing still
    cur.className = "cursor is-hidden";
    cur.setAttribute("aria-hidden", "true");
    document.body.append(cur);
    const glide = now => {
      const k = reduce || cur.classList.contains("is-pen") ? 1 : 1 - Math.exp((last - now) / GLIDE);
      last = now;
      dot.x += (mouse.x - dot.x) * k; dot.y += (mouse.y - dot.y) * k;
      const there = Math.abs(mouse.x - dot.x) + Math.abs(mouse.y - dot.y) < .1;
      if (there) { Object.assign(dot, mouse); last = 0; }
      cur.style.transform = `translate3d(${dot.x}px, ${dot.y}px, 0)`;
      if (!there) requestAnimationFrame(glide);
    };
    addEventListener("pointermove", e => {
      mouse.x = e.clientX; mouse.y = e.clientY;
      if (cur.classList.contains("is-hidden")) { // appears right under the mouse
        Object.assign(dot, mouse);
        cur.classList.remove("is-hidden");
        document.documentElement.classList.add("has-cursor");
      }
      if (!last) { last = performance.now(); requestAnimationFrame(glide); }
    }, { passive: true });
    document.addEventListener("mouseleave", () => cur.classList.add("is-hidden"));
    document.addEventListener("mouseover", e => {
      const on = sel => !!e.target.closest(sel);
      cur.classList.toggle("is-link", on("[data-cursor], a, button"));
      cur.classList.toggle("is-film", on(".reel__frame, .p-film__player, .embed__open, .clip") || (on(".bar:not(.is-solid)") && !!$(".p-film")));
      cur.classList.toggle("is-pen", on("[data-pen]"));   // the pen on the contact page follows without gliding
      cur.classList.toggle("is-text", on("input, textarea")); // fields show the usual text cursor
      if (e.target.tagName === "IFRAME") cur.classList.add("is-hidden"); // YouTube shows its own cursor
    });
  }

  /* ---------- Type fitted by width, never by size ----------
     Makes a headline as wide as its box allows (Archivo runs from 62 to 125 % width).
     It gets as many lines as it needs at `from` percent: 62 = as few as possible. */
  const fitWidth = (el, from = 62) => {
    const set = w => el.style.setProperty("--wide", `${w}%`);
    set(from);
    const lines = el.offsetHeight;
    let lo = 62, hi = 125;
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) / 2;
      set(mid);
      el.offsetHeight > lines || el.scrollWidth > el.clientWidth ? hi = mid : lo = mid;
    }
    set(Math.floor(lo));
  };

  /* ---------- World clock ---------- */
  const cities = window.PR_CITIES || [];
  let ci = Math.max(0, cities.findIndex(c => c.city === store.get("pr-city")));
  const fmt = (tz, sec = true) => new Intl.DateTimeFormat("en-GB", {
    timeZone: tz, hour: "2-digit", minute: "2-digit", second: sec ? "2-digit" : undefined, hour12: false
  }).format(new Date());
  const scramble = (el, txt) => {
    if (reduce) { el.textContent = txt; return; }
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"; let f = 0;
    const run = () => {
      el.textContent = txt.split("").map((ch, i) => (i < f / 2 || ch === " ") ? ch : chars[Math.random() * 26 | 0]).join("");
      if (f++ < txt.length * 2) requestAnimationFrame(run);
    };
    run();
  };
  // Several clock widgets can exist (hero and top bar); they share one city.
  const clocks = $$("[data-clock]");
  const closeClocks = () => clocks.forEach(root => {
    root.classList.remove("is-open"); $(".clock__btn", root).setAttribute("aria-expanded", "false");
  });
  addEventListener("keydown", e => { if (e.key === "Escape") closeClocks(); });
  const updateClocks = () => {
    $$(".clock__time").forEach(t => t.textContent = fmt(cities[ci].tz));
    $$(".clock__list .t").forEach(t => t.textContent = fmt(t.dataset.tz, false));
  };
  const setCity = (i, anim) => {
    ci = i; store.set("pr-city", cities[i].city);
    $$(".clock__city").forEach(el => anim ? scramble(el, cities[i].city) : (el.textContent = cities[i].city));
    $$(".clock__list li button").forEach(b => b.setAttribute("aria-current", String(+b.dataset.i === i)));
    updateClocks();
  };
  clocks.forEach(root => {
    root.innerHTML = `<button class="clock__btn" type="button" aria-expanded="false" title="Change city">
        <span class="clock__dot"></span><span class="clock__city"></span><span class="clock__time"></span></button>
      <ul class="clock__list" aria-label="Choose a city">${cities.map((c, i) => `<li><button type="button" data-i="${i}">
        <span>${esc(c.city)}</span><span class="t" data-tz="${esc(c.tz)}"></span></button></li>`).join("")}</ul>`;
    const btn = $(".clock__btn", root);
    btn.addEventListener("click", e => {
      e.stopPropagation();
      btn.setAttribute("aria-expanded", String(root.classList.toggle("is-open")));
    });
    $$("li button", root).forEach(b => b.addEventListener("click", () => { setCity(+b.dataset.i, true); closeClocks(); }));
  });
  if (clocks.length && cities.length) {
    document.addEventListener("click", closeClocks);
    setCity(ci, false);
    setInterval(updateClocks, 1000);
  }

  /* ---------- Top bar ----------
     Home: never over the hero and showreel. Below them (and on project pages)
     it leaves at once when you scroll down and returns as a glass bar when you scroll up. */
  const bar = $(".bar");
  const reelEl = $("#reel");
  let lastY = scrollY, solidT;
  const onScroll = () => {
    if (!bar || document.body.classList.contains("menu-open")) return;
    const y = Math.max(0, scrollY), down = y > lastY;
    lastY = y;
    const inIntro = !!reelEl && reelEl.getBoundingClientRect().bottom > 80;
    bar.classList.toggle("is-hidden", inIntro || down);
    clearTimeout(solidT);
    // on the way down it leaves as it is and turns into glass out of sight
    if (down) solidT = setTimeout(() => bar.classList.toggle("is-solid", scrollY > 40), 600);
    else bar.classList.toggle("is-solid", y > 40);
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  // opened from the top bar or, over the hero where the bar is hidden, from the small "Menu" in the hero
  const menuBtns = $$("[data-menu]"), menu = $("#menu");
  const setMenu = open => {
    document.body.classList.toggle("menu-open", open);
    menu && (menu.inert = !open);
    menuBtns.forEach(b => b.setAttribute("aria-expanded", String(open)));
    const barBtn = $(".bar [data-menu]");
    barBtn && (barBtn.textContent = open ? "Close" : "Menu");
    if (open && menu) $("a", menu).focus({ preventScroll: true });
  };
  menu && (menu.inert = true);
  menuBtns.forEach(b => b.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open"))));
  $$("[data-menu-link]").forEach(a => a.addEventListener("click", () => setMenu(false)));
  addEventListener("keydown", e => {
    if (e.key !== "Escape" || !document.body.classList.contains("menu-open")) return;
    setMenu(false); $(".bar [data-menu]").focus();
  });
  // keyboard users: the hidden bar slides in as soon as something in it gets focus
  bar && bar.addEventListener("focusin", () => bar.classList.remove("is-hidden"));

  /* ---------- Altimeter: a scrollbar that measures altitude ---------- */
  const alti = $("[data-alti]");
  if (alti) {
    const track = $(".alti__track", alti), mark = $(".alti__mark", alti), val = $("[data-alti-val]", alti);
    const TOP = 3798, BASE = 424; // Grossglockner summit → Salzburg
    const max = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
    let hideT;
    const draw = () => {
      alti.classList.add("is-moving"); clearTimeout(hideT); hideT = setTimeout(() => alti.classList.remove("is-moving"), 900);
      const k = clamp(scrollY / max(), 0, 1);
      mark.style.setProperty("--k", (k * 100) + "%");
      const m = Math.round(TOP - k * (TOP - BASE));
      val.textContent = k > .995 ? "Base camp" : k < .005 ? "Summit" : m.toLocaleString("de-AT") + " m";
    };
    const jump = e => {
      const r = track.getBoundingClientRect();
      scrollTo({ top: clamp((e.clientY - r.top) / r.height, 0, 1) * max(), behavior: "auto" });
    };
    let drag = false;
    alti.addEventListener("pointerdown", e => { drag = true; alti.setPointerCapture(e.pointerId); jump(e); });
    alti.addEventListener("pointermove", e => drag && jump(e));
    alti.addEventListener("pointerup", () => drag = false);
    addEventListener("scroll", draw, { passive: true });
    addEventListener("resize", draw);
    draw();
    // out of the way while the index is on screen, its years stand at the same edge
    const list = $(".index");
    if (list) new IntersectionObserver(([e]) => alti.classList.toggle("is-away", e.isIntersecting), { rootMargin: "-20% 0px" }).observe(list);
  }

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -10% 0px" });
  const observe = () => $$(".fade:not(.in), .rv:not(.in)").forEach(el => io.observe(el));

  /* ---------- Page transitions ---------- */
  const curtain = $(".curtain");
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]");
    if (!a || !curtain || reduce) return;
    const href = a.getAttribute("href");
    const file = href.split("#")[0];
    const samePage = file === "" || (page === "project" && file === "project.html");
    // only our own pages fade; mailto:, tel: and other sites open as usual
    if (samePage || a.target || e.metaKey || e.ctrlKey || /^[a-z][a-z0-9+.-]*:/i.test(href)) return;
    e.preventDefault();
    curtain.classList.add("on");
    setTimeout(() => location.href = href, 200);
  });
  addEventListener("pageshow", () => curtain && curtain.classList.remove("on"));
  // subpages start covered and fade in
  if (curtain && curtain.classList.contains("on")) requestAnimationFrame(() => setTimeout(() => curtain.classList.remove("on"), 80));

  /* ---------- Easter egg #1: type "dare" anywhere ---------- */
  let buf = "";
  addEventListener("keydown", e => {
    if (e.target.closest("input, textarea") || e.key.length !== 1) return;
    buf = (buf + e.key.toLowerCase()).slice(-4);
    if (buf === "dare") { document.body.classList.add("dare"); setTimeout(() => document.body.classList.remove("dare"), 2600); }
  });

  /* ---------- Easter egg #2: hover the top bar and type "affe" ---------- */
  const affe = $(".affe");
  let overBar = false, abuf = "", affeT;
  if (bar) {
    bar.addEventListener("mouseenter", () => { overBar = true; const img = affe && $("img", affe); if (img && !img.src) img.src = img.dataset.src; });
    bar.addEventListener("mouseleave", () => { overBar = false; abuf = ""; });
  }
  addEventListener("keydown", e => {
    if (!overBar || !affe || e.key.length !== 1) return;
    abuf = (abuf + e.key.toLowerCase()).slice(-4);
    if (abuf === "affe") {
      abuf = ""; affe.classList.add("on");
      clearTimeout(affeT); affeT = setTimeout(() => affe.classList.remove("on"), 2600);
    }
  });

  /* ---------- Easter egg #3: click "Do you dare?" for a paper plane flight through the studio (assets/game, loaded on click) ---------- */
  $$("[data-game]").forEach(el => el.addEventListener("click", () => import("../game/flight.js").then(m => m.fly(el))));

  console.log("%cPINK ROOM%c  we dare.", "color:#e8549a;font:700 16px monospace", "font:12px monospace");
  $$("[data-year]").forEach(el => el.textContent = new Date().getFullYear());

  /* =========================================================
     HOME
     ========================================================= */
  if (page === "home") {
    /* statement: words light up while scrolling */
    const st = $("[data-words]");
    if (st) {
      const walk = node => [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(w => {
            if (!w.trim()) frag.append(w);
            else { const s = document.createElement("span"); s.className = "w"; s.textContent = w; frag.append(s); }
          });
          n.replaceWith(frag);
        } else if (n.classList && n.classList.contains("script")) n.classList.add("w");
        else walk(n);
      });
      walk(st);
    }
    const words = st ? $$(".w", st) : [];

    /* showreel: opens up gently while scrolling, plays inline with sound on click */
    const reel = $(".reel"), frame = $(".reel__frame"), video = $("[data-reel-video]"), play = $("[data-reel-play]");
    let reelStarted = false;
    const onScroll = () => {
      const vh = innerHeight;
      if (words.length) {
        const r = st.getBoundingClientRect();
        const k = clamp((vh * .85 - r.top) / (r.height + vh * .35), 0, 1);
        const n = Math.round(k * words.length);
        words.forEach((w, i) => w.classList.toggle("on", i < n));
      }
      if (reel && frame) {
        const r = reel.getBoundingClientRect();
        const k = clamp((vh - r.top) / (r.height), 0, 1);
        const e = 1 - (1 - clamp(k * 1.6, 0, 1)) ** 2;
        frame.style.setProperty("--ci", `${(1 - e) * 7}%`);
        frame.style.setProperty("--cx", `${(1 - e) * 8}%`);
        frame.style.setProperty("--cr", `${(1 - e) * 10}px`);
        frame.style.setProperty("--sc", 1.06 - e * .05);
        // starts (and only then loads) once the reel is well into view; never by itself with reduced motion
        if (!reelStarted && !reduce && r.top < vh * .9 && video) { reelStarted = true; video.play().catch(() => {}); }
      }
    };
    addEventListener("scroll", () => requestAnimationFrame(onScroll), { passive: true });
    addEventListener("resize", onScroll);
    onScroll();
    filmPlayer(reel, "Showreel");

    /* selected work (grid view) */
    const works = $("[data-works]");
    const featured = P.filter(p => p.featured);
    if (works) works.innerHTML = featured.map((p, i) => {
      const flips = photosOf(p).filter(g => g !== p.cover).slice(0, 3);
      const sizes = i % 3 === 0 ? "100vw" : "(max-width: 820px) 100vw, 50vw"; // every third tile is full width
      return `<a class="work" href="project.html#${esc(p.slug)}" data-cursor="link">
        <div class="work__media rv">
          ${pic(p.cover, `${p.client}, ${p.title}`, sizes)}
          ${flips.map(f => pic(f, "", sizes, "flip")).join("")}
        </div>
        <div class="work__cap fade">
          <span class="work__num">${pad2(i + 1)}</span>
          <span><span class="t">${esc(p.title)}</span><span class="c">${esc(p.client)} · ${esc(p.type)}</span></span>
          <span class="y">${esc(p.year)}</span>
        </div>
      </a>`;
    }).join("");

    /* hover = flip-book through a few frames of the project */
    $$(".work").forEach(w => {
      const fl = $$(".flip", w); if (!fl.length || !fine) return;
      let t, i = -1;
      w.addEventListener("mouseenter", () => {
        t = setInterval(() => {
          fl.forEach(f => f.classList.remove("on"));
          i = (i + 1) % (fl.length + 1);
          if (i < fl.length) fl[i].classList.add("on");
        }, 650);
      });
      w.addEventListener("mouseleave", () => { clearInterval(t); i = -1; fl.forEach(f => f.classList.remove("on")); });
    });

    /* index (default view): the active project shows softly blurred behind the list.
       Mouse: the hovered row. Touch: the row in the middle of the screen while scrolling. */
    const idx = $("[data-index]"), ixs = $(".index"), layers = $$(".index__bg");
    if (idx) idx.insertAdjacentHTML("beforeend", P.map((p, i) => `<a class="index__row" href="project.html#${esc(p.slug)}" ${p.cover ? `data-img="${esc(p.cover)}"` : ""} data-cursor="link">
      <span class="n">${pad2(i + 1)}</span><span class="t">${esc(p.title)}</span><span>${esc(p.client)}</span><span>${esc(p.type)}</span><span class="y">${esc(p.year)}</span></a>`).join(""));
    if (idx && layers.length === 2) {
      const rows = $$(".index__row[data-img]", idx);
      // two layers crossfade, so switching between projects never flashes
      let front = 0, current = null;
      const show = row => {
        ixs.classList.toggle("is-on", !!row);
        rows.forEach(r => r.classList.toggle("is-current", r === row));
        if (!row || row.dataset.img === current) return;
        current = row.dataset.img; front = 1 - front;
        // the small copy is there at once (loaded ahead below), the sharp one covers it as soon as it has arrived
        layers[front].style.backgroundImage = innerWidth < 900 ? `url("${small(current)}")` : `url("${current}"), url("${small(current)}")`;
        layers.forEach((l, i) => l.classList.toggle("is-front", i === front));
      };
      if (fine) {
        rows.forEach(r => r.addEventListener("mouseenter", () => show(r)));
        idx.addEventListener("mouseleave", () => show(null));
      } else {
        const pick = () => {
          if (document.body.dataset.view !== "index") return;
          const mid = innerHeight / 2;
          show(rows.find(r => { const b = r.getBoundingClientRect(); return b.top <= mid && b.bottom > mid; }) || null);
        };
        addEventListener("scroll", () => requestAnimationFrame(pick), { passive: true });
        pick();
      }
    }

    /* loading ahead: the small covers once the page is idle, the first picture of a project when its link is touched */
    addEventListener("load", () => idle(() => { P.forEach(p => p.cover && warm(small(p.cover))); loadAhead(); }));
    const ahead = document.createElement("link");
    ahead.rel = "prefetch"; ahead.href = "project.html";
    document.head.append(ahead);
    ["pointerover", "touchstart"].forEach(type => document.addEventListener(type, e => {
      const a = e.target.closest(".index__row[href], .work"), p = a && P.find(p => a.hash === `#${p.slug}`);
      if (p) warm(p.poster || p.cover);
    }, { passive: true }));

    /* index / grid toggle */
    const setView = v => {
      document.body.dataset.view = v;
      $$(".view-toggle button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === v)));
      observe();
    };
    $$(".view-toggle button").forEach(b => b.addEventListener("click", () => setView(b.dataset.view)));
    $$("[data-view-link]").forEach(a => a.addEventListener("click", () => setView(a.dataset.viewLink)));
    setView(location.hash === "#grid" ? "grid" : "index");

    /* team */
    const team = $("[data-team]");
    if (team) team.innerHTML = (window.PR_TEAM || []).map((m, i) => `<div class="team__row fade">
      <span class="n">${pad2(i + 1)}</span><span class="name">${esc(m.name)}</span><span class="role">${esc(m.role)}</span></div>`).join("");

    $("[data-top]") && $("[data-top]").addEventListener("click", e => { e.preventDefault(); scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });

    /* back from a project: same view, same spot as before */
    const spot = JSON.parse(session.get("pr-home") || "null");
    const fromProject = session.get("pr-project") === "1";
    session.set("pr-project", "0");
    history.scrollRestoration = "manual"; // every other visit starts at the top, a reload too
    if (spot && fromProject && nav !== "reload" && (location.hash === "#back" || nav === "back_forward")) {
      setView(spot.view);
      scrollTo(0, spot.y);
    } else if (nav === "reload" || location.hash === "#back") scrollTo(0, 0);
    if (nav === "reload" || location.hash === "#back") history.replaceState(null, "", location.pathname + location.search);
    addEventListener("pagehide", () => session.set("pr-home", JSON.stringify({ y: Math.round(scrollY), view: document.body.dataset.view })));
    observe();
  }

  /* ---------- One page back (project and legal pages) ----------
     Touch: a swipe from left to right. Trackpad: two fingers sideways, in either direction.
     On the home page the browser's own gesture stays in charge. */
  const leave = () => {
    const fromHere = document.referrer.startsWith(location.origin + "/");
    session.set("pr-project", "1"); // the home page then returns to its old spot
    curtain.classList.add("on");
    setTimeout(() => fromHere ? history.back() : location.href = session.get("pr-home") ? "index.html#back" : "index.html#work", reduce ? 0 : 200);
  };
  const onSwipeBack = go => {
    const menuOpen = () => document.body.classList.contains("menu-open");
    const scrollsSideways = el => { const strip = el.closest(".p-stills"); return strip && strip.scrollWidth > strip.clientWidth; };

    // in its own tab the browser has a back gesture at the screen edge; embedded in another page it may not
    const edge = window.top === window ? 24 : 0;
    let touch = null;
    addEventListener("touchstart", e => {
      const t = e.touches[0];
      touch = e.touches.length === 1 && t.clientX >= edge && !scrollsSideways(e.target) ? { x: t.clientX, y: t.clientY, at: e.timeStamp } : null;
    }, { passive: true });
    addEventListener("touchcancel", () => touch = null); // the browser took over
    addEventListener("touchend", e => {
      if (!touch || menuOpen()) return;
      const t = e.changedTouches[0], dx = t.clientX - touch.x, dy = Math.abs(t.clientY - touch.y);
      if (dx > 60 && dy < dx / 2 && e.timeStamp - touch.at < 1200) go();
      touch = null;
    }, { passive: true });

    // Trackpad. preventDefault keeps the browser from going back a second time on its own.
    // A swipe rolls on for a while, also into the next page: nothing counts until the fingers have paused.
    const PAUSE = 150, FAR = 100; // ms, px
    let way = 0, spent = true, last = performance.now() + 600;
    addEventListener("wheel", e => {
      const now = e.timeStamp, sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (now - last > PAUSE) { way = 0; spent = false; }
      last = Math.max(last, now);
      if (!sideways || e.shiftKey || e.ctrlKey || scrollsSideways(e.target)) return;
      if (e.cancelable) e.preventDefault();
      way += e.deltaX;
      if (spent || menuOpen() || Math.abs(way) < FAR) return;
      spent = true; last = now + 600;
      go();
    }, { passive: false });
  };
  if (page === "legal") onSwipeBack(leave);

  /* =========================================================
     PROJECT DETAIL
     ========================================================= */
  if (page === "project") {
    session.set("pr-project", "1"); // the home page then returns to its old spot
    // our own video with its sound / play / pause button; phones load the -sm.mp4 copy
    const player = (src, poster, attrs) => `
      <video src="${esc(innerWidth < 900 ? src.replace(".mp4", "-sm.mp4") : src)}" poster="${esc(poster)}" muted loop playsinline ${attrs}></video>
      <button class="reel__btn" type="button" data-reel-play data-cursor="link"><span class="reel__state" data-reel-state></span></button>`;
    // a clip between the photos; its poster is assets/img/<name>-poster.jpg
    const clip = src => `<figure class="clip rv">${player(src, src.replace("/video/", "/img/").replace(".mp4", "-poster.jpg"), 'preload="none"')}</figure>`;
    // clips load and run only while they are on screen; one with sound stays paused after it left
    const clipIo = new IntersectionObserver(es => es.forEach(({ target: video, isIntersecting }) => {
      if (!isIntersecting) video.pause();
      else if (video.muted && !reduce) video.play().catch(() => {});
    }), { threshold: .25 });

    const figure = (src, name, sizes, over = "") => `<figure class="rv">${pic(src, name, sizes)}${over && `<p class="spread__over">${esc(over)}</p>`}</figure>`;

    // a film on YouTube: our own picture first, the player loads only after a click
    const youtube = (src, cover) => `
      <figure class="embed rv">
        <button class="embed__open" type="button" data-youtube="${esc(src.split("/").pop())}" data-cursor="link" aria-label="Play the film from YouTube"><img src="${esc(cover)}" alt="" loading="lazy"></button>
        <figcaption>A click on the picture loads the film from YouTube (Google). <a href="privacy.html#youtube">Privacy</a> · <a href="${esc(src)}" target="_blank" rel="noopener">Open on YouTube ↗</a></figcaption>
      </figure>`;
    const playYoutube = btn => btn.addEventListener("click", () => {
      btn.outerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(btn.dataset.youtube)}?autoplay=1&rel=0&modestbranding=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="Film on YouTube"></iframe>`;
    });

    // one magazine spread; where photos and text sit is up to its layout in style.css
    const spread = (s, name, cover) => `
      <section class="spread spread--${esc(s.layout)}">
        ${s.photos.map((src, i) => isClip(src) ? clip(src) : isYoutube(src) ? youtube(src, cover) : figure(src, name, `(max-width: 820px) 100vw, ${i ? 33 : 66}vw`, i ? "" : s.over)).join("")}
        ${s.quote ? `<p class="spread__quote fade">${esc(s.quote)}</p>` : ""}
        ${s.text ? `<div class="spread__text fade">${s.title ? `<h2>${esc(s.title)}</h2>` : ""}<p>${esc(s.text)}</p></div>` : ""}
      </section>`;

    // fills the first screen: the film, or the cover photo (nothing until photos exist)
    const opening = (p, name) => {
      if (p.film) return `
        <section class="p-film">
          <div class="p-film__player">${player(p.film, p.poster, reduce ? 'preload="none"' : "autoplay")}</div>
          ${p.stills ? `<div class="p-stills">${p.stills.map(src => `<img src="${esc(src)}" alt="Still from the film" width="640" height="360">`).join("")}</div>` : ""}
        </section>`;
      if (!p.cover) return "";
      return `
        <section class="p-hero">
          <img src="${esc(p.cover)}" alt="${esc(name)}">
        </section>`;
    };

    // builds the complete <main> of a project
    const build = p => {
      const name = `${p.client}, ${p.title}`;
      const gallery = (p.gallery || []).filter(g => g !== p.cover || p.gallery.length === 1);
      const main = document.createElement("main");
      main.id = "main";
      main.classList.toggle("p-mag", !!p.story);
      main.innerHTML = `${opening(p, name)}
        <section class="p-info">
          <div class="p-facts fade">
          <h1>${esc(p.title)}</h1>
          <dl>
            <dt>Client</dt><dd>${esc(p.client)}</dd>
            <dt>Project</dt><dd>${esc(p.type)}</dd>
            <dt>Year</dt><dd>${esc(p.year)}</dd>
            <dt>Location</dt><dd>${esc(p.location)}</dd>
            <dt>Services</dt><dd>${p.services.map(esc).join("<br>")}</dd>
            ${Object.entries(p.credits || {}).map(([role, who]) => `<dt>${esc(role)}</dt><dd>${esc(who)}</dd>`).join("")}
          </dl>
          </div>
          <div class="p-text fade">
            <p class="lead">${esc(p.intro)}</p>
            <div class="p-text__cols">${p.text.map(t => `<p>${esc(t)}</p>`).join("")}</div>
          </div>
        </section>
        ${p.story ? p.story.map(s => spread(s, name, p.cover)).join("")
          : `<section class="p-gallery">${gallery.map(g => figure(g, name, "(max-width: 820px) 100vw, 50vw")).join("")}</section>`}`;

      const film = $(".p-film__player", main);
      film && filmPlayer(film, "Film");
      $$(".clip", main).forEach((box, i) => { filmPlayer(box, `Clip ${i + 1}`); clipIo.observe($("video", box)); });
      $$("[data-youtube]", main).forEach(playYoutube);
      return main;
    };

    // the film runs from the first moment; if the browser refuses (low power mode), the first touch or key starts it
    const startFilm = main => {
      const video = $(".p-film__player video", main);
      if (!video || reduce || !video.paused) return;
      video.muted = true;
      video.play().catch(() => ["touchend", "keydown"].forEach(type => addEventListener(type, () => video.paused && video.muted && video.play().catch(() => {}), { once: true })));
    };

    const fromUrl = () => P.find(p => p.slug === (location.hash.slice(1) || new URLSearchParams(location.search).get("p"))) || P[0];
    const next = document.createElement("a");
    next.className = "next";
    next.dataset.cursor = "link";
    $(".foot").before(next);
    let current, following;

    const nextIo = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { next.classList.add("in"); nextIo.disconnect(); }
    }), { rootMargin: "0px 0px -15% 0px" });
    const fitTitles = (main = $("main")) => { fitWidth($(".p-facts h1", main), 85); fitWidth($(".next__name", next)); };
    document.fonts.ready.then(() => fitTitles());
    addEventListener("resize", () => fitTitles());

    // `main` is now the page: remove the old one, scroll to `y`, point the last link at the next project
    const settle = (p, main, y = 0) => {
      $$("main").forEach(el => el !== main && el.remove());
      current = p;
      following = P.find(x => x.slug === p.next) || P[(P.indexOf(p) + 1) % P.length];
      document.title = `${p.title} · ${p.client} · PINK ROOM`;
      next.href = `project.html#${following.slug}`;
      next.setAttribute("aria-label", `Next project: ${following.title}`);
      next.innerHTML = `
        <span class="next__label label">Next project</span>
        <span class="next__name" data-name="${esc(following.title)}">${esc(following.title)}</span>
        <i class="next__line"></i>`;
      next.classList.remove("in"); // the line and the name unfold again on the new page
      nextIo.observe($(".next__line", next));
      fitTitles(main);
      startFilm(main);
      scrollTo(0, y);
      observe();
      loadAhead();
      idle(() => warm(following.poster || following.cover));
    };
    const show = (p, y) => {
      const main = build(p);
      $("main").after(main);
      settle(p, main, y);
    };

    /* The next project opens out of the pink line: the line grows to the full width of the screen,
       then the new page unfolds from it upwards and downwards, tinted pink at first. */
    next.addEventListener("click", e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || reduce) return;
      e.preventDefault();
      if ($(".is-opening")) return;
      const p = following, main = build(p), line = $(".next__line", next);
      const y = Math.min(innerHeight, Math.max(0, line.getBoundingClientRect().top));
      const grow = 350, timing = { duration: 950, delay: grow, easing: "cubic-bezier(.7, 0, .2, 1)", fill: "both" };
      main.classList.add("is-opening");
      $("main").after(main);
      fitWidth($(".p-facts h1", main), 85);
      startFilm(main);
      observe();
      line.animate({ left: ["5%", "0%"], right: ["5%", "0%"] }, { duration: grow, easing: "ease-in-out", fill: "both" });
      main.animate([{ opacity: 1, offset: 0 }, { opacity: 1, offset: .3 }, { opacity: 0, offset: 1 }], { ...timing, pseudoElement: "::after" });
      main.animate({ clipPath: [`inset(${y}px 0 ${innerHeight - y}px)`, "inset(0px 0 0px)"] }, timing).finished.then(opening => {
        history.replaceState({ ...history.state, y: scrollY }, ""); // where "back" returns to
        history.pushState({ inside: true }, "", `#${p.slug}`);
        main.classList.remove("is-opening");
        opening.cancel();
        settle(p, main);
      });
    });

    /* Back: the link top left or a swipe. Returns to where the visitor came from. */
    history.scrollRestoration = "manual";
    const back = $("[data-back]");
    const goBack = () => history.state && history.state.inside ? history.back() : leave(); // inside: came through "next project"
    back.addEventListener("click", e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); e.stopPropagation(); // not the page transition for ordinary links
      goBack();
    });
    onSwipeBack(goBack);
    // back, forward and links to another project; not our own #main skip link
    const follow = () => { if (location.hash !== "#main" && fromUrl() !== current) show(fromUrl(), history.state ? history.state.y : 0); };
    addEventListener("popstate", follow);
    addEventListener("hashchange", follow);
    show(fromUrl());

    addEventListener("scroll", () => {
      const hero = $(".p-hero img");
      if (hero && !reduce) hero.style.setProperty("--ps", 1.1 - Math.min(scrollY / innerHeight, 1) * .06); // never below 1.04: some scans have a pale rim;
    }, { passive: true });
  }
})();
