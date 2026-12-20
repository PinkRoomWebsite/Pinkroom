/*
  Liquid cursor with a starling flock.

  - The dot (or the ring over links) is liquid: when the mouse moves, it
    pulls out into a tail that narrows like a drop.
  - Behind it flies a small flock of particles, like starlings over Rome in
    winter. Each one chases a point a little further back along the mouse
    path, so the flock bends with every curve. Most stay close to the
    cursor, only a few trail further behind. Neighbours keep apart, line up
    and flutter a little (boids).
  - Both have an RGB split: every shape is drawn in cyan, magenta and yellow,
    slightly apart, multiplied together. Where all three overlap it is black,
    at the edges the colours fan out.

  main.js still moves the .cursor element and sets its classes (is-link,
  is-hidden); this file reads them and hides the element. A transparent 2D
  canvas on top of the page, drawn only while something moves. Touch screens
  and reduced motion keep the plain cursor. Every tuning value lives in CONFIG.
*/
(() => {
  const cur = document.querySelector(".cursor");
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!cur || !fine || reduce) return;

  const CONFIG = {
    // cursor
    dot: 5,           // dot radius (px), as in style.css
    ring: 17,         // ring radius over links (px)
    head: 0.35,       // how fast the head follows the mouse (0–1 per frame)
    tail: 0.2,        // how fast the tail follows the head; lower = longer tail
    maxTail: 90,      // longest tail (px)
    thin: 0.6,        // how much the tail narrows (0 = straight, 1 = to a point)
    split: 0.08,      // RGB fan at the tail end, as a share of the tail length
    morph: 0.18,      // dot ↔ ring speed (0–1 per frame)
    // flock
    birds: 90,
    trail: 16,        // the furthest birds follow the path this many frames back
    front: 2.4,       // > 1 puts more birds near the cursor, fewer far back
    pull: 0.08,       // how hard a bird is drawn to its point on the path
    drag: 0.86,       // velocity kept per frame
    near: 14,         // neighbours within this distance (px) steer together
    align: 0.05,      // how much a bird matches its neighbours' heading
    space: 5,         // birds closer than this (px) push apart
    push: 0.3,        // strength of that push
    wander: 0.6,      // random flutter
    size: 1.3,        // bird radius at the front (px); the last ones are half
    birdSplit: 0.3,   // RGB split of a bird, as a share of its speed (px)…
    birdSplitMax: 1.2, // …but never more than this many bird radii
    awake: 4,         // mouse speed (px per frame) that shows the full flock
    fade: 0.93,       // how fast the flock fades once the mouse rests
  };
  const INKS = ["#00ffff", "#ff00ff", "#ffff00"]; // cyan, magenta, yellow: multiplied they make black

  const canvas = document.createElement("canvas");
  canvas.className = "cursor-fx";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  document.body.append(canvas);
  document.documentElement.classList.add("has-cursor-fx");

  const mouse = { x: -100, y: -100 }, head = { ...mouse }, tail = { ...mouse };
  const path = [];                                    // recent mouse positions, newest first
  const birds = Array.from({ length: CONFIG.birds }, () => {
    const k = Math.random() ** CONFIG.front;           // 0 = right behind the cursor, 1 = far back
    return { x: 0, y: 0, vx: 0, vy: 0, lag: 1 + Math.round(k * (CONFIG.trail - 1)), r: CONFIG.size * (1 - k / 2) };
  });
  let ring = 0, show = 0, running = false, last = null;

  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    wake();
  };

  /* ---------- motion ---------- */
  const moveCursor = () => {
    head.x += (mouse.x - head.x) * CONFIG.head; head.y += (mouse.y - head.y) * CONFIG.head;
    tail.x += (head.x - tail.x) * CONFIG.tail; tail.y += (head.y - tail.y) * CONFIG.tail;
    const dx = head.x - tail.x, dy = head.y - tail.y, len = Math.hypot(dx, dy);
    if (len > CONFIG.maxTail) { tail.x = head.x - dx / len * CONFIG.maxTail; tail.y = head.y - dy / len * CONFIG.maxTail; }
    ring += ((cur.classList.contains("is-link") ? 1 : 0) - ring) * CONFIG.morph;
  };

  const moveFlock = () => {
    path.unshift({ x: mouse.x, y: mouse.y });
    if (path.length > CONFIG.trail) path.pop();
    const speed = last ? Math.hypot(mouse.x - last.x, mouse.y - last.y) : 0;
    last = { ...mouse };
    show = Math.max(show * CONFIG.fade, Math.min(1, speed / CONFIG.awake));
    for (const b of birds) {
      const t = path[Math.min(b.lag, path.length - 1)];
      b.vx += (t.x - b.x) * CONFIG.pull; b.vy += (t.y - b.y) * CONFIG.pull;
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
      b.vx += (Math.random() - .5) * CONFIG.wander; b.vy += (Math.random() - .5) * CONFIG.wander;
      b.vx *= CONFIG.drag; b.vy *= CONFIG.drag;
      b.x += b.vx; b.y += b.vy;
    }
  };

  /* ---------- drawing ---------- */
  // outline of a drop: circle ra at a, circle rb at b, joined by their tangents
  const drop = (a, b, ra, rb) => {
    const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
    ctx.beginPath();
    if (d <= ra - rb + .01) { ctx.arc(a.x, a.y, ra, 0, Math.PI * 2); return; }
    const t = Math.atan2(dy, dx), f = Math.acos((ra - rb) / d);
    ctx.arc(a.x, a.y, ra, t - f, t + f);
    ctx.arc(b.x, b.y, rb, t + f, t - f + Math.PI * 2);
    ctx.closePath();
  };

  const draw = () => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.globalCompositeOperation = "multiply";
    const dx = head.x - tail.x, dy = head.y - tail.y, len = Math.hypot(dx, dy);
    const r = CONFIG.dot + (CONFIG.ring - CONFIG.dot) * ring;
    const rb = r * (1 - CONFIG.thin * Math.min(1, len / (r * 6)));
    const hidden = cur.classList.contains("is-hidden");

    INKS.forEach((ink, i) => {
      const s = (i - 1) * CONFIG.split;                // -1, 0, +1: the tail end fans out across
      ctx.fillStyle = ctx.strokeStyle = ink;

      // the flock: each bird split along its own motion
      ctx.globalAlpha = show;
      ctx.beginPath();
      for (const b of birds) {
        const v = Math.hypot(b.vx, b.vy) || 1;
        const o = (i - 1) * Math.min(CONFIG.birdSplit, CONFIG.birdSplitMax * b.r / v); // capped, so a bird stays one bird
        ctx.moveTo(b.x + b.vx * o + b.r, b.y + b.vy * o);
        ctx.arc(b.x + b.vx * o, b.y + b.vy * o, b.r, 0, Math.PI * 2);
      }
      ctx.fill();

      // the cursor: filled dot, or hollow ring over links
      if (hidden) return;
      drop(head, { x: tail.x - dy * s, y: tail.y + dx * s }, r, rb);
      ctx.globalAlpha = 1 - ring; ctx.fill();
      ctx.globalAlpha = ring; ctx.lineWidth = 1; ctx.stroke();
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  };

  const frame = () => {
    moveCursor(); moveFlock(); draw();
    const still = Math.hypot(mouse.x - tail.x, mouse.y - tail.y) < .2 && show < .01
      && Math.abs(ring - (cur.classList.contains("is-link") ? 1 : 0)) < .002;
    running = !still;
    if (running) requestAnimationFrame(frame);
  };
  const wake = () => { if (!running) { running = true; requestAnimationFrame(frame); } };

  addEventListener("pointermove", e => {
    if (mouse.x < 0) {                                // first move: everything starts at the mouse
      head.x = tail.x = e.clientX; head.y = tail.y = e.clientY;
      birds.forEach(b => { b.x = e.clientX; b.y = e.clientY; });
    }
    mouse.x = e.clientX; mouse.y = e.clientY; wake();
  }, { passive: true });
  new MutationObserver(wake).observe(cur, { attributeFilter: ["class"] }); // link / hidden
  addEventListener("resize", resize);
  resize();
})();
