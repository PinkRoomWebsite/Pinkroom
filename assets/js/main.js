/* PINK ROOM — prototype interactions (no dependencies) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const P = window.PR_PROJECTS || [];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const page = document.body.dataset.page;
  const pad2 = n => String(n).padStart(2, "0");

  /* ---------- Loader (once per session) ---------- */
  const loader = $(".loader");
  const finishLoad = () => {
    loader && loader.classList.add("is-done");
    document.documentElement.classList.add("is-loaded");
    document.body.classList.add("is-loaded");
  };
  let seen = false; try { seen = !!sessionStorage.getItem("pr-seen"); sessionStorage.setItem("pr-seen", "1"); } catch (e) {}
  if (loader && !seen && !reduce) {
    const c = $(".loader__count", loader); const t0 = performance.now(); const dur = 1400;
    const tick = now => {
      const k = Math.min(1, (now - t0) / dur); const e = 1 - Math.pow(1 - k, 3);
      c.textContent = String(Math.round(e * 100)).padStart(3, "0");
      k < 1 ? requestAnimationFrame(tick) : setTimeout(finishLoad, 150);
    };
    requestAnimationFrame(tick);
  } else { loader && (loader.style.transition = "none"); requestAnimationFrame(finishLoad); }

  /* ---------- Custom cursor ---------- */
  const cur = $(".cursor");
  if (cur && fine) {
    const lab = $("span", cur); let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
    addEventListener("mousemove", e => { x = e.clientX; y = e.clientY; }, { passive: true });
    document.addEventListener("mouseleave", () => cur.classList.add("is-hidden"));
    document.addEventListener("mouseenter", () => cur.classList.remove("is-hidden"));
    const loop = () => { cx += (x - cx) * .22; cy += (y - cy) * .22; cur.style.transform = `translate3d(${cx}px,${cy}px,0)`; requestAnimationFrame(loop); };
    loop();
    document.addEventListener("mouseover", e => {
      const t = e.target.closest("[data-cursor], a, button");
      cur.classList.remove("is-link", "is-label");
      if (!t) return;
      if (t.dataset.cursor === "label") { cur.classList.add("is-label"); lab.textContent = t.dataset.label || "View"; }
      else cur.classList.add("is-link");
    });
  }

  /* ---------- World clock ---------- */
  const cities = window.PR_CITIES || [];
  let saved = null; try { saved = localStorage.getItem("pr-city"); } catch (e) {}
  let ci = Math.max(0, cities.findIndex(c => c.city === saved));
  const fmt = (tz, sec = true) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: sec ? "2-digit" : undefined, hour12: false }).format(new Date());
  const scramble = (el, txt) => {
    if (reduce) { el.textContent = txt; return; }
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"; let f = 0;
    const run = () => {
      el.textContent = txt.split("").map((ch, i) => (i < f / 2 || ch === " ") ? ch : chars[Math.random() * 26 | 0]).join("");
      if (f++ < txt.length * 2) requestAnimationFrame(run);
    }; run();
  };
  $$("[data-clock]").forEach(root => {
    root.innerHTML = `<button class="clock__btn" type="button" aria-haspopup="listbox" aria-expanded="false" data-cursor="link" title="Change city">
      <span class="clock__dot"></span><span class="clock__city"></span><span class="clock__time"></span></button>
      <ul class="clock__list" role="listbox">${cities.map((c, i) => `<li><button type="button" data-i="${i}" data-cursor="link"><span>${c.city}</span><span class="t" data-tz="${c.tz}"></span></button></li>`).join("")}</ul>`;
    const btn = $(".clock__btn", root), city = $(".clock__city", root), time = $(".clock__time", root);
    const setCity = (i, anim) => {
      ci = i; try { localStorage.setItem("pr-city", cities[i].city); } catch (e) {}
      anim ? scramble(city, cities[i].city) : (city.textContent = cities[i].city);
      $$("li button", root).forEach(b => b.setAttribute("aria-current", +b.dataset.i === i));
      $$("[data-coords]").forEach(el => el.textContent = cities[i].coords);
      update();
    };
    const update = () => {
      time.textContent = fmt(cities[ci].tz);
      $$(".t", root).forEach(t => t.textContent = fmt(t.dataset.tz, false));
    };
    btn.addEventListener("click", e => { e.stopPropagation(); const o = root.classList.toggle("is-open"); btn.setAttribute("aria-expanded", o); });
    $$("li button", root).forEach(b => b.addEventListener("click", () => { setCity(+b.dataset.i, true); root.classList.remove("is-open"); btn.setAttribute("aria-expanded", false); }));
    document.addEventListener("click", () => { root.classList.remove("is-open"); btn.setAttribute("aria-expanded", false); });
    setCity(ci, false); setInterval(update, 1000);
  });

  /* ---------- Top bar: hide on scroll down, show on up ---------- */
  const bar = $(".bar"); let lastY = scrollY;
  addEventListener("scroll", () => {
    const y = scrollY;
    if (bar) { bar.classList.toggle("is-hidden", y > lastY && y > 200); bar.classList.toggle("is-solid", y > 40); }
    lastY = y;
  }, { passive: true });

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -10% 0px" });
  const observe = () => $$(".fade:not(.in), .rv:not(.in)").forEach(el => io.observe(el));

  /* ---------- Page transitions ---------- */
  const curtain = $(".curtain");
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]");
    if (!a || !curtain || reduce) return;
    const href = a.getAttribute("href");
    if (href.startsWith("#") || a.target || (href.split("#")[0] === location.pathname.split("/").pop() && page === "project") || e.metaKey || e.ctrlKey || /^https?:/.test(href)) return;
    e.preventDefault(); curtain.classList.add("on");
    setTimeout(() => location.href = href, 650);
  });
  addEventListener("pageshow", () => curtain && curtain.classList.remove("on"));

  /* ---------- Video modal (YouTube, privacy mode, loaded on click) ---------- */
  const modal = $(".modal");
  const openFilm = id => {
    if (!modal) return;
    $(".modal__inner", modal).innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="Film"></iframe>`;
    const yt = $(".modal__yt", modal); yt && (yt.href = `https://youtu.be/${id}`);
    modal.classList.add("on");
  };
  const closeFilm = () => { if (!modal) return; modal.classList.remove("on"); setTimeout(() => $(".modal__inner", modal).innerHTML = "", 400); };
  document.addEventListener("click", e => { const t = e.target.closest("[data-play]"); if (t) openFilm(t.dataset.play); });
  modal && modal.addEventListener("click", e => { if (!e.target.closest("iframe")) closeFilm(); });
  addEventListener("keydown", e => e.key === "Escape" && closeFilm());

  /* ---------- Easter egg #1: type "dare" ---------- */
  let buf = "";
  addEventListener("keydown", e => {
    if (e.target.closest("input, textarea")) return;
    buf = (buf + e.key.toLowerCase()).slice(-4);
    if (buf === "dare") { document.body.classList.add("dare"); setTimeout(() => document.body.classList.remove("dare"), 2600); }
  });
  console.log("%cPINK ROOM%c  — we dare. (psst: type it)", "color:#e8549a;font:700 16px monospace", "font:12px monospace");

  const yr = $("[data-year]"); yr && (yr.textContent = new Date().getFullYear());

  /* =========================================================
     HOME
     ========================================================= */
  if (page === "home") {
    /* topo mark follows the mouse a little */
    const topo = $(".hero__topo");
    if (topo && fine && !reduce) {
      let tx = 0, ty = 0, ax = 0, ay = 0;
      addEventListener("mousemove", e => { tx = (e.clientX / innerWidth - .5); ty = (e.clientY / innerHeight - .5); }, { passive: true });
      const l = () => { ax += (tx - ax) * .04; ay += (ty - ay) * .04; topo.style.transform = `translate(${ax * -40}px, ${ay * -30 + scrollY * .15}px) rotate(${ax * 8}deg)`; requestAnimationFrame(l); }; l();
    }

    /* statement: words light up while scrolling */
    const st = $("[data-words]");
    if (st) {
      const walk = node => [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(w => { if (!w.trim()) frag.append(w); else { const s = document.createElement("span"); s.className = "w"; s.textContent = w; frag.append(s); } });
          n.replaceWith(frag);
        } else if (n.classList && n.classList.contains("script")) n.classList.add("w");
        else walk(n);
      });
      walk(st);
    }
    const words = st ? $$(".w", st) : [];

    /* showreel grows with scroll */
    const reel = $(".reel"), frame = $(".reel__frame"), lazyV = $("[data-lazy-video]");
    let reelStarted = false;

    const onScroll = () => {
      const vh = innerHeight;
      if (words.length) {
        const r = st.getBoundingClientRect();
        const k = Math.min(1, Math.max(0, (vh * .85 - r.top) / (r.height + vh * .35)));
        const n = Math.round(k * words.length);
        words.forEach((w, i) => w.classList.toggle("on", i < n));
      }
      if (reel && frame) {
        const r = reel.getBoundingClientRect();
        const k = Math.min(1, Math.max(0, -r.top / (r.height - vh)));
        const e = 1 - Math.pow(1 - k, 2);
        frame.style.setProperty("--ci", `${(1 - e) * 26}%`);
        frame.style.setProperty("--cx", `${(1 - e) * 30}%`);
        frame.style.setProperty("--sc", 1.25 - e * .25);
        frame.style.setProperty("--ui", Math.max(0, (e - .75) * 4));
        if (!reelStarted && r.top < vh && lazyV) { reelStarted = true; lazyV.preload = "auto"; lazyV.play().catch(() => {}); }
      }
    };
    addEventListener("scroll", () => requestAnimationFrame(onScroll), { passive: true });
    addEventListener("resize", onScroll); onScroll();

    /* render selected work */
    const works = $("[data-works]");
    const featured = P.filter(p => p.featured);
    if (works) works.innerHTML = featured.map((p, i) => {
      const flips = (p.gallery || []).filter(g => g !== p.cover).slice(0, 3);
      return `<a class="work" href="project.html#${p.slug}" data-cursor="label" data-label="View">
        <div class="work__media rv">
          <img src="${p.cover}" alt="${p.client} — ${p.title}" loading="${i < 2 ? "eager" : "lazy"}">
          ${flips.map(f => `<img class="flip" src="${f}" alt="" loading="lazy">`).join("")}
        </div>
        <div class="work__cap fade">
          <span class="work__num">${pad2(i + 1)}</span>
          <span><span class="t">${p.title}</span><span class="c">${p.client} — ${p.type}</span></span>
          <span class="y">${p.year}</span>
        </div>
      </a>`;
    }).join("");

    /* hover = flip-book through a few frames of the project */
    $$(".work").forEach(w => {
      const fl = $$(".flip", w); if (!fl.length || !fine) return;
      let t, i = -1;
      w.addEventListener("mouseenter", () => { t = setInterval(() => { fl.forEach(f => f.classList.remove("on")); i = (i + 1) % (fl.length + 1); if (i < fl.length) fl[i].classList.add("on"); }, 650); });
      w.addEventListener("mouseleave", () => { clearInterval(t); i = -1; fl.forEach(f => f.classList.remove("on")); });
    });

    /* index list + floating preview */
    const idx = $("[data-index]"), prev = $(".preview"), pimg = prev && $("img", prev);
    if (idx) idx.insertAdjacentHTML("beforeend", P.map((p, i) => `<a class="index__row" href="project.html#${p.slug}" data-img="${p.cover}" data-cursor="link">
      <span class="n">${pad2(i + 1)}</span><span class="t">${p.title}</span><span>${p.client}</span><span>${p.type}</span><span class="y">${p.year}</span></a>`).join(""));
    if (idx && prev && fine) {
      let px = 0, py = 0, qx = 0, qy = 0, on = false;
      idx.addEventListener("mousemove", e => { px = e.clientX; py = e.clientY; });
      $$(".index__row[data-img]", idx).forEach(r => {
        r.addEventListener("mouseenter", () => { pimg.src = r.dataset.img; prev.classList.add("on"); on = true; });
        r.addEventListener("mouseleave", () => { prev.classList.remove("on"); on = false; });
      });
      const l = () => { qx += (px - qx) * .15; qy += (py - qy) * .15; prev.style.left = qx + "px"; prev.style.top = qy + "px"; requestAnimationFrame(l); }; l();
    }

    /* grid / index toggle */
    const setView = v => {
      document.body.dataset.view = v;
      $$(".view-toggle button").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === v));
      observe();
    };
    $$(".view-toggle button").forEach(b => b.addEventListener("click", () => setView(b.dataset.view)));
    $$("[data-view-link]").forEach(a => a.addEventListener("click", () => setView(a.dataset.viewLink)));
    if (location.hash === "#index") setView("index");

    /* team */
    const team = $("[data-team]");
    if (team) team.innerHTML = (window.PR_TEAM || []).map((m, i) => `<div class="team__row fade" ${m.img ? `data-img="${m.img}"` : ""}>
      <span class="n">${pad2(i + 1)}</span><span class="name">${m.name}</span><span class="role">${m.role}</span></div>`).join("");
    if (team && prev && fine) {
      let px = 0, py = 0;
      team.addEventListener("mousemove", e => { prev.style.left = e.clientX + "px"; prev.style.top = e.clientY + "px"; });
      $$(".team__row[data-img]", team).forEach(r => {
        r.addEventListener("mouseenter", () => { pimg.src = r.dataset.img; prev.classList.add("on"); });
        r.addEventListener("mouseleave", () => prev.classList.remove("on"));
      });
    }

    $("[data-top]") && $("[data-top]").addEventListener("click", e => { e.preventDefault(); scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });
    observe();
  }

  /* =========================================================
     PROJECT DETAIL
     ========================================================= */
  if (page === "project") {
    const slug = location.hash.slice(1) || new URLSearchParams(location.search).get("p");
    addEventListener("hashchange", () => { scrollTo(0, 0); location.reload(); });
    let i = P.findIndex(p => p.slug === slug); if (i < 0) i = 0;
    const p = P[i], next = P[(i + 1) % P.length];
    document.title = `${p.title} — ${p.client} — PINK ROOM`;
    const root = $("[data-project]");
    root.innerHTML = `
      <section class="p-hero">
        ${p.loop ? `<video src="${p.loop}" poster="${p.cover}" muted loop playsinline autoplay></video>` : `<img src="${p.cover}" alt="${p.client} — ${p.title}">`}
        <div class="p-hero__shade"></div>
        <div class="p-hero__title"><h1>${p.title}</h1><span class="label">${p.client} — ${p.year}</span></div>
      </section>
      <section class="p-info">
        <dl class="fade">
          <dt>Client</dt><dd>${p.client}</dd>
          <dt>Project</dt><dd>${p.type}</dd>
          <dt>Year</dt><dd>${p.year}</dd>
          <dt>Location</dt><dd>${p.location}</dd>
          <dt>Services</dt><dd>${p.services.join("<br>")}</dd>
        </dl>
        <div class="p-text fade">
          <p class="lead">${p.intro}</p>
          ${p.text.map(t => `<p>${t}</p>`).join("")}
        </div>
      </section>
      ${p.youtube ? `<section class="p-video"><button class="facade" data-yt="${p.youtube}" data-cursor="label" data-label="Play" aria-label="Play film">
          <img src="${p.gallery[0] || p.cover}" alt=""><span>Watch the film ▶</span></button></section>` : ""}
      <section class="p-gallery">${p.gallery.filter(g => g !== p.cover || p.gallery.length === 1).map(g => `<figure class="rv"><img src="${g}" alt="${p.client} — ${p.title}" loading="lazy"></figure>`).join("")}</section>
      <a class="p-next" href="project.html#${next.slug}" data-cursor="label" data-label="Next">
        <div class="p-next__row"><span class="mute">(Next project)</span><span>${next.client}</span></div>
        <div class="p-next__title"><b>${next.title}</b><span class="p-next__img"><img src="${next.cover}" alt="" loading="lazy"></span></div>
      </a>`;
    const fac = $(".facade");
    fac && fac.addEventListener("click", () => { fac.outerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${fac.dataset.yt}?autoplay=1&rel=0&modestbranding=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${p.title}"></iframe>`; });
    const hero = $(".p-hero img, .p-hero video");
    addEventListener("scroll", () => { if (hero && !reduce) hero.style.setProperty("--ps", 1.1 - Math.min(scrollY / innerHeight, 1) * .1); }, { passive: true });
    observe();
  }
})();
