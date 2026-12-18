/*
  PINK ROOM — site interactions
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
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------- Loader (once per session) ---------- */
  const loader = $(".loader");
  const finishLoad = () => {
    loader && loader.classList.add("is-done");
    document.body.classList.add("is-loaded");
  };
  let seen = false;
  try { seen = !!sessionStorage.getItem("pr-seen"); sessionStorage.setItem("pr-seen", "1"); } catch (e) {}
  if (loader && !seen && !reduce) {
    const c = $(".loader__count", loader), t0 = performance.now(), dur = 1400;
    const tick = now => {
      const k = Math.min(1, (now - t0) / dur);
      c.textContent = String(Math.round((1 - (1 - k) ** 3) * 100)).padStart(3, "0");
      k < 1 ? requestAnimationFrame(tick) : setTimeout(finishLoad, 150);
    };
    requestAnimationFrame(tick);
  } else {
    loader && (loader.style.transition = "none");
    requestAnimationFrame(finishLoad);
  }

  /* ---------- Pointer (shared by cursor and "We dare.") ---------- */
  const pointer = { x: innerWidth / 2, y: innerHeight / 2, active: false };
  addEventListener("pointermove", e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; }, { passive: true });
  document.addEventListener("pointerleave", () => pointer.active = false);

  /* ---------- Custom cursor ---------- */
  const cur = $(".cursor");
  if (cur && fine) {
    let cx = pointer.x, cy = pointer.y;
    document.addEventListener("mouseleave", () => cur.classList.add("is-hidden"));
    document.addEventListener("mouseenter", () => cur.classList.remove("is-hidden"));
    const loop = () => {
      cx += (pointer.x - cx) * .22; cy += (pointer.y - cy) * .22;
      cur.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener("mouseover", e => {
      cur.classList.toggle("is-link", !!e.target.closest("[data-cursor], a, button"));
    });
  }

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
  $$("[data-clock]").forEach(root => {
    root.innerHTML = `<button class="clock__btn" type="button" aria-haspopup="listbox" aria-expanded="false" title="Change city">
        <span class="clock__dot"></span><span class="clock__city"></span><span class="clock__time"></span></button>
      <ul class="clock__list" role="listbox">${cities.map((c, i) => `<li><button type="button" data-i="${i}">
        <span>${esc(c.city)}</span><span class="t" data-tz="${esc(c.tz)}"></span></button></li>`).join("")}</ul>`;
    const btn = $(".clock__btn", root), city = $(".clock__city", root), time = $(".clock__time", root);
    const close = () => { root.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); };
    const update = () => {
      time.textContent = fmt(cities[ci].tz);
      $$(".t", root).forEach(t => t.textContent = fmt(t.dataset.tz, false));
    };
    const setCity = (i, anim) => {
      ci = i; store.set("pr-city", cities[i].city);
      anim ? scramble(city, cities[i].city) : (city.textContent = cities[i].city);
      $$("li button", root).forEach(b => b.setAttribute("aria-current", String(+b.dataset.i === i)));
      $$("[data-coords]").forEach(el => el.textContent = cities[i].coords);
      update();
    };
    btn.addEventListener("click", e => {
      e.stopPropagation();
      btn.setAttribute("aria-expanded", String(root.classList.toggle("is-open")));
    });
    $$("li button", root).forEach(b => b.addEventListener("click", () => { setCity(+b.dataset.i, true); close(); }));
    document.addEventListener("click", close);
    setCity(ci, false);
    setInterval(update, 1000);
  });

  /* ---------- Top bar: hides on scroll down, returns as a glass bar on scroll up ---------- */
  const bar = $(".bar");
  let lastY = scrollY;
  addEventListener("scroll", () => {
    const y = scrollY;
    if (bar && !document.body.classList.contains("menu-open")) {
      bar.classList.toggle("is-hidden", y > lastY && y > 200);
      bar.classList.toggle("is-solid", y > 40);
    }
    lastY = y;
  }, { passive: true });

  /* ---------- Mobile menu ---------- */
  const menuBtn = $("[data-menu]");
  const setMenu = open => {
    document.body.classList.toggle("menu-open", open);
    menuBtn && (menuBtn.textContent = open ? "Close" : "Menu", menuBtn.setAttribute("aria-expanded", String(open)));
  };
  menuBtn && menuBtn.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
  $$("[data-menu-link]").forEach(a => a.addEventListener("click", () => setMenu(false)));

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
    const samePage = href.split("#")[0] === "" || (page === "project" && href.split("#")[0] === "project.html");
    if (samePage || a.target || e.metaKey || e.ctrlKey || /^https?:/.test(href)) return;
    e.preventDefault();
    curtain.classList.add("on");
    setTimeout(() => location.href = href, 650);
  });
  addEventListener("pageshow", () => curtain && curtain.classList.remove("on"));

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
    bar.addEventListener("mouseenter", () => overBar = true);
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

  console.log("%cPINK ROOM%c  — we dare.", "color:#e8549a;font:700 16px monospace", "font:12px monospace");
  $$("[data-year]").forEach(el => el.textContent = new Date().getFullYear());

  /* =========================================================
     HOME
     ========================================================= */
  if (page === "home") {
    /* "Creative Production House" spans the full width */
    const fit = $("[data-fit]");
    const fitText = () => {
      if (!fit) return;
      fit.style.fontSize = "100px";
      fit.style.fontSize = (100 * fit.parentElement.clientWidth / fit.offsetWidth) + "px";
    };
    fitText();
    document.fonts && document.fonts.ready.then(fitText);
    addEventListener("resize", fitText);

    /* "We dare." — a heavy object. Idle: it falls and lands on the wordmark.
       While the cursor moves: zero gravity, it drifts along with the cursor's motion. */
    const hero = $("[data-hero]"), dare = $("[data-dare]");
    if (hero && dare) {
      const floors = $$(".wordmark .mask");   // the masks never move, the letters inside slide in on load
      const G = 2600;           // gravity when idle (px/s²)
      const PUSH = 3.2;         // how strongly cursor motion carries the word
      const AIR = 1.6;          // drag while floating (1/s)
      const IDLE_MS = 650;      // time without movement before gravity returns
      const body = { x: 0, y: 0, vx: 0, vy: 0, tilt: 0 };
      let lastMove = 0, push = { x: 0, y: 0 }, prev = null, last = performance.now();

      const place = () => {   // rest on the right end of ROOM
        const h = hero.getBoundingClientRect(), r = floors[1].getBoundingClientRect();
        body.x = r.right - h.left - dare.offsetWidth;
        body.y = r.top - h.top - dare.offsetHeight * .72;
        body.vx = body.vy = 0;
      };
      hero.addEventListener("pointermove", e => {
        if (prev) { push.x += e.clientX - prev.x; push.y += e.clientY - prev.y; }
        prev = { x: e.clientX, y: e.clientY };
        lastMove = performance.now();
      });
      hero.addEventListener("pointerleave", () => prev = null);
      addEventListener("resize", place);

      // the top edge of whatever lies under the word: a wordmark line, or the hero's bottom
      const floorUnder = (h, x, y, w) => floors.reduce((top, el) => {
        const r = el.getBoundingClientRect(), l = r.left - h.left, t = r.top - h.top;
        const overlaps = x + w * .7 > l && x + w * .3 < l + r.width;
        return overlaps && y + dare.offsetHeight * .72 <= t + 1 ? Math.min(top, t) : top;
      }, h.height);

      const step = now => {
        const dt = Math.min(.033, (now - last) / 1000); last = now;
        const h = hero.getBoundingClientRect(), w = dare.offsetWidth, sink = dare.offsetHeight * .72;
        const floating = now - lastMove < IDLE_MS;

        body.vx += push.x * PUSH; body.vy += push.y * PUSH; push.x = push.y = 0;
        if (!floating) body.vy += G * dt;
        const drag = Math.exp(-(floating ? AIR : .4) * dt);
        body.vx *= drag; body.vy *= drag;
        const y0 = body.y;
        body.x += body.vx * dt; body.y += body.vy * dt;

        // walls, ceiling and floor; landing is heavy (almost no bounce)
        if (body.x < 0) { body.x = 0; body.vx *= -.2; }
        if (body.x > h.width - w) { body.x = h.width - w; body.vx *= -.2; }
        if (body.y < 60) { body.y = 60; body.vy *= -.2; }
        const floor = floorUnder(h, body.x, y0, w);
        if (body.y + sink > floor) { body.y = floor - sink; body.vy *= -.12; body.vx *= .82; }

        body.tilt += (clamp(body.vx * .012, -7, 7) - 4 - body.tilt) * .08;
        dare.style.transform = `translate3d(${body.x}px, ${body.y}px, 0) rotate(${body.tilt}deg)`;
        if (!reduce) requestAnimationFrame(step);
      };
      const start = () => { place(); step(performance.now()); };
      document.fonts ? document.fonts.ready.then(start) : start();
    }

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
        frame.style.setProperty("--sc", 1.06 - e * .06);
        if (!reelStarted && r.top < vh && video) { reelStarted = true; video.play().catch(() => {}); }
      }
    };
    addEventListener("scroll", () => requestAnimationFrame(onScroll), { passive: true });
    addEventListener("resize", onScroll);
    onScroll();
    play && video && play.addEventListener("click", () => {
      reel.classList.add("is-playing");
      video.loop = false; video.muted = false; video.controls = true; video.currentTime = 0;
      video.play().catch(() => {});
    });
    video && video.addEventListener("ended", () => {
      reel.classList.remove("is-playing");
      video.controls = false; video.muted = true; video.loop = true; video.play().catch(() => {});
    });

    /* selected work (grid view) */
    const works = $("[data-works]");
    const featured = P.filter(p => p.featured);
    if (works) works.innerHTML = featured.map((p, i) => {
      const flips = (p.gallery || []).filter(g => g !== p.cover).slice(0, 3);
      return `<a class="work" href="project.html#${esc(p.slug)}" data-cursor="link">
        <div class="work__media rv">
          <img src="${esc(p.cover)}" alt="${esc(p.client)} — ${esc(p.title)}" loading="lazy">
          ${flips.map(f => `<img class="flip" src="${esc(f)}" alt="" loading="lazy">`).join("")}
        </div>
        <div class="work__cap fade">
          <span class="work__num">${pad2(i + 1)}</span>
          <span><span class="t">${esc(p.title)}</span><span class="c">${esc(p.client)} — ${esc(p.type)}</span></span>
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

    /* index (default view): hovered project shows softly blurred behind the list */
    const idx = $("[data-index]"), ixs = $(".index"), ibg = $(".index__bg");
    if (idx) idx.insertAdjacentHTML("beforeend", P.map((p, i) => `<a class="index__row" href="project.html#${esc(p.slug)}" data-img="${esc(p.cover)}" data-cursor="link">
      <span class="n">${pad2(i + 1)}</span><span class="t">${esc(p.title)}</span><span>${esc(p.client)}</span><span>${esc(p.type)}</span><span class="y">${esc(p.year)}</span></a>`).join(""));
    if (idx && ibg) {
      $$(".index__row[data-img]", idx).forEach(r => r.addEventListener("mouseenter", () => {
        ibg.style.backgroundImage = `url("${r.dataset.img}")`;
        ixs.classList.add("is-on");
      }));
      idx.addEventListener("mouseleave", () => ixs.classList.remove("is-on"));
    }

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
    observe();
  }

  /* =========================================================
     PROJECT DETAIL
     ========================================================= */
  if (page === "project") {
    const slug = location.hash.slice(1) || new URLSearchParams(location.search).get("p");
    addEventListener("hashchange", () => { scrollTo(0, 0); location.reload(); });
    const p = P.find(x => x.slug === slug) || P[0];
    document.title = `${p.title} — ${p.client} — PINK ROOM`;
    const gallery = p.gallery.filter(g => g !== p.cover || p.gallery.length === 1);
    $("[data-project]").innerHTML = `
      <section class="p-hero">
        ${p.loop ? `<video src="${esc(p.loop)}" poster="${esc(p.cover)}" muted loop playsinline autoplay></video>` : `<img src="${esc(p.cover)}" alt="${esc(p.client)} — ${esc(p.title)}">`}
        <div class="p-hero__shade"></div>
        <div class="p-hero__title"><h1>${esc(p.title)}</h1><span class="label">${esc(p.client)} — ${esc(p.year)}</span></div>
      </section>
      <section class="p-info">
        <dl class="fade">
          <dt>Client</dt><dd>${esc(p.client)}</dd>
          <dt>Project</dt><dd>${esc(p.type)}</dd>
          <dt>Year</dt><dd>${esc(p.year)}</dd>
          <dt>Location</dt><dd>${esc(p.location)}</dd>
          <dt>Services</dt><dd>${p.services.map(esc).join("<br>")}</dd>
        </dl>
        <div class="p-text fade">
          <p class="lead">${esc(p.intro)}</p>
          ${p.text.map(t => `<p>${esc(t)}</p>`).join("")}
        </div>
      </section>
      ${p.youtube ? `<section class="p-video"><button class="facade" type="button" data-yt="${esc(p.youtube)}" data-cursor="link" aria-label="Play film">
          <img src="${esc(p.gallery[0] || p.cover)}" alt=""><span>Watch the film ▶</span></button>
          <a class="p-video__ext" href="https://youtu.be/${esc(p.youtube)}" target="_blank" rel="noopener">Open on YouTube ↗</a></section>` : ""}
      <section class="p-gallery">${gallery.map(g => `<figure class="rv"><img src="${esc(g)}" alt="${esc(p.client)} — ${esc(p.title)}" loading="lazy"></figure>`).join("")}</section>`;
    const fac = $(".facade");
    fac && fac.addEventListener("click", () => {
      fac.outerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(fac.dataset.yt)}?autoplay=1&rel=0&modestbranding=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(p.title)}"></iframe>`;
    });
    const heroMedia = $(".p-hero img, .p-hero video");
    addEventListener("scroll", () => {
      if (heroMedia && !reduce) heroMedia.style.setProperty("--ps", 1.1 - Math.min(scrollY / innerHeight, 1) * .1);
    }, { passive: true });
    observe();
  }
})();
