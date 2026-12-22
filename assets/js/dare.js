/*
  "We dare." — the floating word in the hero, as a real 2D rigid body.

  - The word is a box with mass and rotational inertia, under moon gravity.
  - Press and drag: a stiff, critically damped spring pins the exact point you
    grabbed to the cursor. It acts on that point, not the centre, so it
    creates torque: the word hangs, swings and turns like a real object held
    at one spot, with no rubber-band lag.
  - On load it falls in from above the screen and comes to rest on PINK. This
    fall is worked out in advance and played as one browser animation, so it
    stays smooth even while the page is still loading pictures and films.
  - Let go: it keeps its momentum and spin and flies on in a slow arc.
  - Its four corners collide with the walls, the header line and the top of
    the PINK ROOM wordmark, so it can never sink into or under the logo.
    Friction and a little bounce let it tip over and settle flat.

  Every tuning value lives in CONFIG. No dependencies.
*/
(() => {
  const hero = document.querySelector("[data-hero]");
  const word = document.querySelector("[data-dare]");
  if (!hero || !word) return;

  const CONFIG = {
    gravity: 420,      // px/s², moon-like: long, slow arcs
    grip: 60,          // grab stiffness as a frequency (rad/s); higher = firmer hold
    air: 0.08,         // linear air drag (1/s); almost none, so throws carry
    airSpin: 0.15,     // angular air drag (1/s)
    bounce: 0.25,      // restitution on impact
    friction: 0.5,     // Coulomb friction on contact
    nudge: 0.8,        // how much plain hovering carries the word
    substeps: 10,
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const floors = [...document.querySelectorAll(".wordmark .mask")]; // masks never move; their letters slide in on load
  const header = hero.querySelector(".hero__top");

  // Body state in hero coordinates. Mass is 1, so forces are accelerations.
  const b = { x: 0, y: 0, vx: 0, vy: 0, a: 0, w: 0, box: null, half: null, inertia: 1 };
  const cursor = { x: 0, y: 0, dx: 0, dy: 0, inside: false };
  const target = { x: 0, y: 0, vx: 0, vy: 0 }; // cursor as the grab spring sees it, interpolated per substep
  let grab = null;   // { rx, ry }: grabbed point in the word's own (unrotated) frame
  let bounds = null; // { left, right, top, floor }
  let falling = false; // on its way in: the ceiling is open until it is through
  let last = 0;
  let entry = null; // { path, play }: the fall on load, until it has landed or is caught

  const local = e => { const h = hero.getBoundingClientRect(); return { x: e.clientX - h.left, y: e.clientY - h.top }; };
  const rotate = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

  const measure = () => {
    const h = hero.getBoundingClientRect();
    const top = header ? header.getBoundingClientRect().bottom - h.top + 12 : 0;
    const floor = Math.min(...floors.map(el => el.getBoundingClientRect().top - h.top));
    bounds = { left: 0, right: h.width, top, floor };
    b.box = inkBox();
    b.half = { w: word.offsetWidth / 2, h: word.offsetHeight / 2 }; // kept, so no frame has to ask the layout
    const bw = b.box.x1 - b.box.x0, bh = b.box.y1 - b.box.y0;
    b.inertia = (bw * bw + bh * bh) / 12;
  };

  // The collision box hugs the drawn glyphs (script ascenders reach past the
  // line box), measured from the font itself. Coordinates are relative to the
  // element's centre, which is also the rotation origin and centre of mass.
  const inkBox = () => {
    const cs = getComputedStyle(word), w = word.offsetWidth, h = word.offsetHeight;
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = ctx.measureText(word.textContent);
    const base = (h - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
    return {
      x0: -m.actualBoundingBoxLeft - w / 2, x1: m.actualBoundingBoxRight - w / 2,
      y0: base - m.actualBoundingBoxAscent - h / 2, y1: base + m.actualBoundingBoxDescent - h / 2,
    };
  };

  const place = () => {               // above the screen, over the middle of PINK
    measure();
    const r = floors[0].getBoundingClientRect(), h = hero.getBoundingClientRect();
    b.x = r.left - h.left + r.width / 2 - (b.box.x0 + b.box.x1) / 2;
    b.y = reduce ? bounds.floor - b.box.y1 : -2 * b.box.y1; // reduced motion: already lying there
    b.a = reduce ? 0 : -.1;           // slightly tilted, so it lands on one end and settles
    falling = !reduce;
    word.style.visibility = "visible";
  };

  /* ---- input ---- */
  hero.addEventListener("pointermove", e => {
    const p = local(e);
    if (cursor.inside && !grab && !entry) { cursor.dx += p.x - cursor.x; cursor.dy += p.y - cursor.y; }
    Object.assign(cursor, p, { inside: true });
  });
  hero.addEventListener("pointerleave", () => cursor.inside = false);

  word.addEventListener("pointerdown", e => {
    e.preventDefault();
    if (entry) live();
    word.setPointerCapture(e.pointerId);
    const p = local(e);
    Object.assign(cursor, p, { inside: true });
    const [rx, ry] = rotate(p.x - b.x, p.y - b.y, -b.a);
    grab = { rx, ry };
    Object.assign(target, p, { vx: 0, vy: 0 });
    word.classList.add("is-held");
  });
  const release = () => { grab = null; word.classList.remove("is-held"); };
  word.addEventListener("pointerup", release);
  word.addEventListener("pointercancel", release);
  word.addEventListener("pointermove", e => { if (grab) Object.assign(cursor, local(e)); });

  /* ---- physics ---- */
  // Apply an impulse (jx, jy) at offset (rx, ry) from the centre.
  const impulse = (jx, jy, rx, ry) => {
    b.vx += jx; b.vy += jy;
    b.w += (rx * jy - ry * jx) / b.inertia;
  };

  // One corner against one wall; (nx, ny) is the wall normal, pointing into free space.
  const contact = (rx, ry, depth, nx, ny) => {
    if (depth <= 0) return;
    b.x += nx * depth; b.y += ny * depth;                 // push out
    const vx = b.vx - b.w * ry, vy = b.vy + b.w * rx;     // velocity of that corner
    const vn = vx * nx + vy * ny;
    if (vn >= 0) return;
    const rn = rx * ny - ry * nx;
    const jn = -(1 + CONFIG.bounce) * vn / (1 + rn * rn / b.inertia);
    impulse(jn * nx, jn * ny, rx, ry);
    const tx = -ny, ty = nx, vt = vx * tx + vy * ty;      // friction along the wall
    const rt = rx * ty - ry * tx;
    const jt = Math.max(-CONFIG.friction * jn, Math.min(CONFIG.friction * jn, -vt / (1 + rt * rt / b.inertia)));
    impulse(jt * tx, jt * ty, rx, ry);
  };

  const collide = () => {
    const { x0, x1, y0, y1 } = b.box;
    if (b.y + y0 > bounds.top + 40) falling = false;
    for (const [cx, cy] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) {
      const [rx, ry] = rotate(cx, cy, b.a);
      const px = b.x + rx, py = b.y + ry;
      contact(rx, ry, py - bounds.floor, 0, -1);
      if (!falling) contact(rx, ry, bounds.top - py, 0, 1);
      contact(rx, ry, bounds.left - px, 1, 0);
      contact(rx, ry, px - bounds.right, -1, 0);
    }
  };

  const tick = dt => {
    let fx = 0, fy = CONFIG.gravity;
    if (grab) {                                           // spring + damper on the grabbed point
      const k = CONFIG.grip * CONFIG.grip, c = 2 * CONFIG.grip; // critically damped
      target.x += target.vx * dt; target.y += target.vy * dt;
      const [rx, ry] = rotate(grab.rx, grab.ry, b.a);
      const vx = b.vx - b.w * ry, vy = b.vy + b.w * rx;
      // damp the velocity *relative to the cursor*, so moving the mouse is not resisted
      const sx = k * (target.x - b.x - rx) + c * (target.vx - vx);
      const sy = k * (target.y - b.y - ry) + c * (target.vy - vy);
      fx += sx; fy += sy;
      b.w += (rx * sy - ry * sx) / b.inertia * dt;       // torque from pulling off-centre
    }
    b.vx += fx * dt; b.vy += fy * dt;
    const air = Math.exp(-CONFIG.air * dt);
    b.vx *= air; b.vy *= air; b.w *= Math.exp(-CONFIG.airSpin * dt);
    b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
    collide();
  };

  const pose = ({ x, y, a }) => `translate3d(${x - b.half.w}px, ${y - b.half.h}px, 0) rotate(${a}rad)`;

  const step = now => {
    const dt = Math.min(1 / 20, (now - last) / 1000) || 1 / 60; last = now;
    if (grab) {                                           // spread this frame's cursor move over the substeps
      target.vx = (cursor.x - target.x) / dt; target.vy = (cursor.y - target.y) / dt;
    } else { b.vx += cursor.dx * CONFIG.nudge; b.vy += cursor.dy * CONFIG.nudge; }
    cursor.dx = cursor.dy = 0;
    for (let i = 0; i < CONFIG.substeps; i++) tick(dt / CONFIG.substeps);
    word.style.transform = pose(b);
    requestAnimationFrame(step);
  };

  /* ---- the fall on load ---- */
  const FPS = 60;
  const fall = () => {
    const path = [];
    for (let still = 0; still < 15 && path.length < 10 * FPS;) {
      path.push({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, a: b.a, w: b.w });
      for (let i = 0; i < CONFIG.substeps; i++) tick(1 / FPS / CONFIG.substeps);
      still = Math.hypot(b.vx, b.vy) < 8 && Math.abs(b.w) < .03 ? still + 1 : 0;
    }
    const play = word.animate(path.map(p => ({ transform: pose(p) })), { duration: path.length / FPS * 1000, fill: "forwards" });
    entry = { path, play };
    play.onfinish = live;
  };
  // from here on the word reacts to the cursor; it takes over exactly where the fall is
  const live = () => {
    const { path, play } = entry;
    entry = null;
    Object.assign(b, path[Math.min(path.length - 1, Math.floor(play.currentTime / 1000 * FPS))]);
    falling = b.y + b.box.y0 < bounds.top + 40;
    word.style.transform = pose(b);
    play.onfinish = null;
    play.cancel();
    last = performance.now();
    requestAnimationFrame(step);
  };

  const start = () => {
    place();
    if (reduce) word.style.transform = pose(b); else fall();
  };
  addEventListener("resize", () => {
    if (!b.box) return; // not on screen yet
    if (entry) live();
    measure(); collide();
    if (reduce) { place(); word.style.transform = pose(b); }
  });
  // the fall begins once the loader is gone
  const whenLoaded = () => document.body.classList.contains("is-loaded") && !document.querySelector(".loader") ? start() : requestAnimationFrame(whenLoaded);
  document.fonts.ready.then(whenLoaded);
})();
