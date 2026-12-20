/*
  Particle trail behind the cursor.

  When the mouse moves, a dense stream of tiny particles flows out of the
  cursor along the path it took, like a murmuration of starlings: thick
  right at the cursor, thinning and fading towards the end. The stream is as
  wide as the cursor. Over links, where the cursor is the bigger ring, the
  stream grows with it and its particles turn into tiny colourless rings.
  Each particle eases towards its own spot on the path, the first ones
  instantly, the last ones slowly, so the stream starts right at the cursor,
  follows every curve and feels liquid. When the mouse rests, the trail
  shortens smoothly back into the cursor. The dot's particles have a faint
  RGB split along their motion: a soft cyan and a soft pink copy, slightly
  apart, behind each ink-coloured particle.

  main.js moves the dot (window.PR_CURSOR) and sets its classes; this is a
  transparent 2D canvas just under it, drawn only while particles are out.
  Touch screens and reduced motion get no trail. Tuning values in CONFIG.
*/
(() => {
  const cur = document.querySelector(".cursor");
  const dot = window.PR_CURSOR;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!cur || !dot || reduce) return;              // main.js only sets PR_CURSOR for mouse users

  const CONFIG = {
    count: 700,       // number of particles
    length: 90,       // longest trail (px along the path)
    stretch: 12,      // trail length per px/frame of cursor speed, up to `length`
    grow: 0.25,       // how fast the trail lengthens or shortens (0–1 per frame)
    front: 2.2,       // > 1 packs more particles near the cursor, fewer far back
    dot: 5,           // cursor radius (px), as in style.css…
    ring: 17,         // …and over links
    taper: 0.35,      // how much the stream narrows towards its end
    ease: [1, 0.2],   // how fast a particle follows its spot: first one … last one (0–1 per frame)
    wobble: 0.25,     // slow sideways drift (share of the stream width)
    size: 1,          // particle size at the cursor (px); the last ones are half
    ringSize: 2.4,    // particle ring diameter over links (px)
    split: 0.6,       // RGB split as a share of the particle's speed (px)…
    splitMax: 1.5,    // …but never more than this (px)
    fringe: ["#8ccfe0", "#eaa6c4"], // the split's two colours: soft cyan, soft pink
    fringeAlpha: 0.35,              // how visible they are
    bands: 6,         // particles fade out towards the end in this many steps
  };

  const canvas = document.createElement("canvas");
  canvas.className = "cursor-fx";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  document.body.append(canvas);

  const rnd = (a, b) => a + Math.random() * (b - a);
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; // soft -1…1, most near 0
  const path = [];                                     // recent cursor positions, newest first, ~`length` px long
  const dots = Array.from({ length: CONFIG.count }, () => {
    const k = Math.random() ** CONFIG.front;            // 0 = at the cursor, 1 = end of the trail
    const side = gauss();
    return {
      x: dot.x, y: dot.y, vx: 0, vy: 0, k, side,
      phase: rnd(0, 6.3), freq: rnd(.02, .05),
      ease: CONFIG.ease[0] + (CONFIG.ease[1] - CONFIG.ease[0]) * Math.sqrt(k),
      size: CONFIG.size * (1 - k / 2),
      band: Math.min(CONFIG.bands - 1, Math.floor(k * CONFIG.bands)),
    };
  });
  let len = 0, ring = 0, running = false, time = 0, last = { ...dot };

  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  // point and direction at distance s back along the path
  const along = s => {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], d = Math.hypot(b.x - a.x, b.y - a.y);
      if (s <= d && d > 0) { const t = s / d; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: (a.x - b.x) / d, dy: (a.y - b.y) / d }; }
      s -= d;
    }
    const e = path[path.length - 1] || dot;
    return { x: e.x, y: e.y, dx: 0, dy: 0 };
  };

  const step = () => {
    time++;
    const speed = Math.hypot(dot.x - last.x, dot.y - last.y);
    last = { x: dot.x, y: dot.y };
    if (speed > .05 || !path.length) path.unshift({ ...last });
    // drop points beyond the longest trail
    for (let i = 1, s = 0; i < path.length; i++) {
      s += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
      if (s > CONFIG.length * 1.5) { path.length = i + 1; break; }
    }
    len += (Math.min(CONFIG.length, speed * CONFIG.stretch) - len) * CONFIG.grow;
    ring += ((cur.classList.contains("is-link") ? 1 : 0) - ring) * .15;
    const r = CONFIG.dot + (CONFIG.ring - CONFIG.dot) * ring;

    for (const p of dots) {
      const t = along(p.k * len);
      const across = p.side + Math.sin(time * p.freq + p.phase) * CONFIG.wobble; // place across the stream
      const w = r * (1 - CONFIG.taper * p.k) * across;
      const tx = t.x - t.dy * w, ty = t.y + t.dx * w;
      p.vx = (tx - p.x) * p.ease; p.vy = (ty - p.y) * p.ease;
      p.x += p.vx; p.y += p.vy;
    }
  };

  // all particles of one fade band as one path: squares, or tiny rings over links
  // (those are left out inside the cursor ring, so the stream starts at its outline)
  const shape = (band, offset, rings) => {
    const inside = (CONFIG.dot + (CONFIG.ring - CONFIG.dot) * ring) ** 2;
    ctx.beginPath();
    for (const p of dots) {
      if (p.band !== band || rings && (p.x - dot.x) ** 2 + (p.y - dot.y) ** 2 < inside) continue;
      const v = Math.hypot(p.vx, p.vy) || 1;
      const o = offset * Math.min(CONFIG.split, CONFIG.splitMax / v); // split along its own motion
      const x = p.x + p.vx * o, y = p.y + p.vy * o;
      if (rings) { const r = CONFIG.ringSize * p.size / 2; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); }
      else ctx.rect(x - p.size / 2, y - p.size / 2, p.size, p.size);
    }
  };

  const draw = () => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const show = Math.min(1, len / 8);                 // a barely moving cursor shows almost nothing
    if (cur.classList.contains("is-hidden") || show < .01) return;
    const ink = getComputedStyle(document.body).getPropertyValue("--ink").trim() || "#151515";
    for (let band = 0; band < CONFIG.bands; band++) {  // the further back, the fainter
      const a = show * (1 - band / CONFIG.bands) ** 1.5;
      if (ring < .99) {                                // the dot: ink particles with a faint RGB split
        CONFIG.fringe.forEach((c, i) => {
          ctx.globalAlpha = a * CONFIG.fringeAlpha * (1 - ring);
          ctx.fillStyle = c; shape(band, i ? 1 : -1, false); ctx.fill();
        });
        ctx.globalAlpha = a * (1 - ring);
        ctx.fillStyle = ink; shape(band, 0, false); ctx.fill();
      }
      if (ring > .01) {                                // the ring: tiny outlined particles, no colour
        ctx.globalAlpha = a * ring;
        ctx.strokeStyle = ink; ctx.lineWidth = .6; shape(band, 0, true); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  };

  const frame = () => {
    step(); draw();
    running = len > .05 || Math.hypot(dot.x - last.x, dot.y - last.y) > .05;
    if (running) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  };

  addEventListener("pointermove", () => {
    if (!running) { running = true; requestAnimationFrame(frame); }
  }, { passive: true });
  addEventListener("resize", resize);
  resize();
})();
