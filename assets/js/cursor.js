/*
  Particle trail behind the cursor.

  When the mouse moves, a dense cloud of tiny particles flows after it along
  the path it took, like a murmuration of starlings: thick right behind the
  cursor, thinning out further back. Each particle eases towards its own spot
  on that path, so the cloud follows every curve, never gets ahead of the
  mouse and feels liquid. Every particle has a small RGB split along its
  motion (cyan, magenta and yellow multiplied, black where they overlap).
  When the mouse rests, the path shrinks back into the cursor and the cloud
  fades.

  The cursor dot and the ring over links stay the ones from main.js. This is
  a transparent 2D canvas under them, drawn only while particles are out.
  Touch screens and reduced motion get no trail. Every tuning value lives in
  CONFIG.
*/
(() => {
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine || reduce) return;

  const CONFIG = {
    count: 700,       // number of particles
    follow: 0.22,     // the dot's easing in main.js: the trail starts at the dot, not ahead of it
    length: 90,       // trail length (px along the mouse path)
    memory: 20,       // the path forgets positions older than this (frames), so it shrinks at rest
    front: 2.2,       // > 1 packs more particles near the cursor, fewer far back
    spread: 2,        // cloud width right at the cursor (px)…
    widen: 0.12,      // …growing by this much per px further back
    ease: [0.25, 0.5], // range of how fast particles follow their spot (0–1 per frame); mixed = liquid
    wobble: 0.6,      // slow sideways drift of each particle (share of the cloud width)
    size: 1,          // particle size near the cursor (px); the last ones are half
    split: 0.6,       // RGB split as a share of the particle's speed (px)…
    splitMax: 1.5,    // …but never more than this (px)
    awake: 3,         // mouse speed (px per frame) that shows the full trail
    fade: 0.92,       // how fast the trail fades once the mouse rests
  };
  const INKS = ["#00ffff", "#ff00ff", "#ffff00"]; // cyan, magenta, yellow: multiplied they make black

  const canvas = document.createElement("canvas");
  canvas.className = "cursor-fx";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  document.body.append(canvas);

  const rnd = (a, b) => a + Math.random() * (b - a);
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; // soft -1…1, most near 0
  const mouse = { x: -1, y: -1 }, dot = { x: 0, y: 0 };
  let path = [];                                       // recent mouse positions, newest first
  const dots = Array.from({ length: CONFIG.count }, () => {
    const k = Math.random() ** CONFIG.front;            // 0 = at the cursor, 1 = end of the trail
    return {
      x: 0, y: 0, vx: 0, vy: 0, k,
      side: gauss(), phase: rnd(0, 6.3), freq: rnd(.02, .06),
      ease: rnd(...CONFIG.ease), size: CONFIG.size * (1 - k / 2),
    };
  });
  let show = 0, running = false, last = null, time = 0;

  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  // point (and direction) at distance s back along the path
  const along = s => {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], d = Math.hypot(b.x - a.x, b.y - a.y);
      if (s <= d && d > 0) { const t = s / d; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: (a.x - b.x) / d, dy: (a.y - b.y) / d }; }
      s -= d;
    }
    const e = path[path.length - 1];
    return { x: e.x, y: e.y, dx: 0, dy: 0 };
  };

  const step = () => {
    time++;
    dot.x += (mouse.x - dot.x) * CONFIG.follow; dot.y += (mouse.y - dot.y) * CONFIG.follow;
    path.unshift({ x: dot.x, y: dot.y });
    if (path.length > CONFIG.memory) path.length = CONFIG.memory;
    const speed = last ? Math.hypot(dot.x - last.x, dot.y - last.y) : 0;
    last = { ...dot };
    show = Math.max(show * CONFIG.fade, Math.min(1, speed / CONFIG.awake));

    for (const p of dots) {
      const s = p.k * CONFIG.length;
      const t = along(s);
      const w = (CONFIG.spread + s * CONFIG.widen) * (p.side + Math.sin(time * p.freq + p.phase) * CONFIG.wobble);
      const tx = t.x - t.dy * w, ty = t.y + t.dx * w;  // sideways from the path
      p.vx = (tx - p.x) * p.ease; p.vy = (ty - p.y) * p.ease;
      p.x += p.vx; p.y += p.vy;
    }
  };

  const draw = () => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = show;
    INKS.forEach((ink, i) => {
      ctx.fillStyle = ink;
      ctx.beginPath();
      for (const p of dots) {
        const v = Math.hypot(p.vx, p.vy) || 1;
        const o = (i - 1) * Math.min(CONFIG.split, CONFIG.splitMax / v); // split along its own motion
        ctx.rect(p.x + p.vx * o - p.size / 2, p.y + p.vy * o - p.size / 2, p.size, p.size);
      }
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  };

  const frame = () => {
    step(); draw();
    running = show > .01;
    if (running) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  };

  addEventListener("pointermove", e => {
    if (mouse.x < 0) [dot, ...dots].forEach(p => { p.x = e.clientX; p.y = e.clientY; }); // first move: start at the mouse
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (!running) { running = true; requestAnimationFrame(frame); }
  }, { passive: true });
  addEventListener("resize", resize);
  resize();
})();
