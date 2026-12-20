/*
  Starling cursor.

  Behind the cursor flies a small flock of tiny birds, like starlings over
  Rome in winter. Every bird chases a point a little further back along the
  path the mouse took, so the flock bends with every curve you draw. On the
  way the birds keep apart, line up with their neighbours and flutter a
  little (classic boids), which makes the swarm breathe instead of following
  in a line. When the mouse rests, the flock folds back into the cursor and
  fades.

  The cursor itself stays the dot from main.js. This is a transparent 2D
  canvas on top of the page, drawn only while the flock is out. Touch screens
  and reduced motion get no flock. Every tuning value lives in CONFIG.
*/
(() => {
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine || reduce) return;

  const CONFIG = {
    birds: 140,       // flock size
    trail: 30,        // the last bird follows the path this many frames back
    pull: 0.06,       // how hard a bird is drawn to its point on the path
    maxSpeed: 40,     // px per frame
    drag: 0.88,       // velocity kept per frame
    near: 18,         // neighbours within this distance (px) steer together
    align: 0.05,      // how much a bird matches its neighbours' heading
    space: 6,         // birds closer than this (px) push apart
    push: 0.35,       // strength of that push
    wander: 0.8,      // random flutter
    size: 3,          // bird length (px)
    awake: 4,         // mouse speed (px per frame) that shows the full flock
    fade: 0.965,      // how fast the flock fades once the mouse rests
  };

  const canvas = document.createElement("canvas");
  canvas.className = "flock";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  document.body.append(canvas);

  const mouse = { x: -1, y: -1 };
  const path = [];                                    // recent mouse positions, newest first
  const birds = Array.from({ length: CONFIG.birds }, () => ({
    x: 0, y: 0, vx: 0, vy: 0,
    lag: 1 + Math.floor(Math.random() ** 0.7 * (CONFIG.trail - 1)), // a few more birds near the front
  }));
  let show = 0, running = false, last = null;

  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const step = () => {
    path.unshift({ x: mouse.x, y: mouse.y });
    if (path.length > CONFIG.trail) path.pop();
    const speed = last ? Math.hypot(mouse.x - last.x, mouse.y - last.y) : 0;
    last = { ...mouse };
    show = Math.max(show * CONFIG.fade, Math.min(1, speed / CONFIG.awake));

    for (const b of birds) {
      const t = path[Math.min(b.lag, path.length - 1)];
      b.vx += (t.x - b.x) * CONFIG.pull;
      b.vy += (t.y - b.y) * CONFIG.pull;
      let ax = 0, ay = 0, n = 0;
      for (const o of birds) {                        // neighbours: line up, keep apart
        if (o === b) continue;
        const dx = b.x - o.x, dy = b.y - o.y, d2 = dx * dx + dy * dy;
        if (d2 > CONFIG.near * CONFIG.near) continue;
        ax += o.vx; ay += o.vy; n++;
        if (d2 < CONFIG.space * CONFIG.space && d2 > 0) {
          const d = Math.sqrt(d2);
          b.vx += dx / d * CONFIG.push; b.vy += dy / d * CONFIG.push;
        }
      }
      if (n) { b.vx += (ax / n - b.vx) * CONFIG.align; b.vy += (ay / n - b.vy) * CONFIG.align; }
      b.vx += (Math.random() - .5) * CONFIG.wander;
      b.vy += (Math.random() - .5) * CONFIG.wander;
      b.vx *= CONFIG.drag; b.vy *= CONFIG.drag;
      const v = Math.hypot(b.vx, b.vy);
      if (v > CONFIG.maxSpeed) { b.vx *= CONFIG.maxSpeed / v; b.vy *= CONFIG.maxSpeed / v; }
      b.x += b.vx; b.y += b.vy;
    }
  };

  const draw = () => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.globalAlpha = show;
    ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue("--ink").trim() || "#151515";
    ctx.lineWidth = 1.3;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (const b of birds) {                          // each bird is a short dash along its heading
      const v = Math.hypot(b.vx, b.vy) || 1, l = CONFIG.size / 2;
      ctx.moveTo(b.x - b.vx / v * l, b.y - b.vy / v * l);
      ctx.lineTo(b.x + b.vx / v * l, b.y + b.vy / v * l);
    }
    ctx.stroke();
  };

  const frame = () => {
    step(); draw();
    running = show > .01;
    if (running) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  };

  addEventListener("pointermove", e => {
    if (mouse.x < 0) birds.forEach(b => { b.x = e.clientX; b.y = e.clientY; }); // first move: start at the mouse
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (!running) { running = true; requestAnimationFrame(frame); }
  }, { passive: true });
  addEventListener("resize", resize);
  resize();
})();
