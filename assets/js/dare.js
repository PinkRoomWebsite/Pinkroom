/*
  "We dare." — the floating word in the hero.

  The word is a rigid body with weight:
  - Cursor still  → gravity fades back in and the word drifts down slowly until it lands on the PINK ROOM wordmark.
  - Cursor moving → zero gravity; the word is carried along with the cursor's motion,
                    and circling around it makes it spin.
  - Cursor fast   → the letters break apart and fly like a flock of starlings (boids),
                    then gather and settle back into the word.

  Every tuning value lives in CONFIG. No dependencies.
*/
(() => {
  const hero = document.querySelector("[data-hero]");
  const word = document.querySelector("[data-dare]");
  if (!hero || !word) return;

  const CONFIG = {
    gravity: 900,        // px/s² once the cursor has been still for a while
    gravityFadeIn: 1.2,  // s until full gravity after the cursor stops
    air: 2.2,            // drag (1/s): high air drag = slow, floaty descent
    push: 3,             // how strongly cursor movement carries the word
    spin: 0.5,           // how strongly circling the cursor spins the word
    spinDrag: 1.8,       // angular drag (1/s)
    restTilt: -4,        // deg, angle when lying on the wordmark
    swarmSpeed: 2600,    // px/s cursor speed that scatters the letters
    swarmTime: 1.6,      // s the flock keeps flying after the last fast move
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const floors = [...document.querySelectorAll(".wordmark .mask")]; // masks never move; the letters inside slide in on load
  const header = hero.querySelector(".hero__top");                     // the word stays below the headline
  const ceiling = h => (header ? header.getBoundingClientRect().bottom - h.top : 0) + 12;

  /* Split the word into letters and remember where each one sits inside the word */
  const text = word.textContent;
  word.textContent = "";
  const letters = [...text].map(ch => {
    const el = document.createElement("span");
    el.className = "dare__l";
    el.textContent = ch === " " ? "\u00a0" : ch;
    word.append(el);
    return { el, ox: 0, oy: 0, x: 0, y: 0, vx: 0, vy: 0, r: 0 };
  });

  const body = { x: 0, y: 0, vx: 0, vy: 0, a: CONFIG.restTilt, va: 0, w: 0, h: 0 };
  const cursor = { x: 0, y: 0, dx: 0, dy: 0, speed: 0, inside: false };
  let stillFor = 99, swarmLeft = 0, regroup = 1, last = performance.now();

  const measure = () => {
    word.classList.remove("is-split");
    const wr = word.getBoundingClientRect();
    body.w = wr.width; body.h = wr.height;
    letters.forEach(l => {
      const r = l.el.getBoundingClientRect();
      l.ox = r.left - wr.left + r.width / 2 - body.w / 2;   // offset from the word's centre
      l.oy = r.top - wr.top + r.height / 2 - body.h / 2;
    });
    word.classList.add("is-split");
  };

  const place = () => {               // lie on the right end of ROOM
    const h = hero.getBoundingClientRect(), r = floors[floors.length - 1].getBoundingClientRect();
    body.x = r.right - h.left - body.w / 2;
    body.y = r.top - h.top - body.h * .22;
    body.vx = body.vy = body.va = 0;
    letters.forEach(l => { l.x = body.x + l.ox; l.y = body.y + l.oy; });
  };

  hero.addEventListener("pointermove", e => {
    const h = hero.getBoundingClientRect(), x = e.clientX - h.left, y = e.clientY - h.top;
    if (cursor.inside) { cursor.dx += x - cursor.x; cursor.dy += y - cursor.y; }
    cursor.x = x; cursor.y = y; cursor.inside = true;
    stillFor = 0;
  });
  hero.addEventListener("pointerleave", () => cursor.inside = false);

  // top edge of the wordmark line under the word (or the hero's bottom)
  const floorUnder = (h, x, bottom) => floors.reduce((top, el) => {
    const r = el.getBoundingClientRect(), l = r.left - h.left, t = r.top - h.top;
    const over = x + body.w * .2 > l && x - body.w * .2 < l + r.width;
    return over && bottom <= t + 1 ? Math.min(top, t) : top;
  }, h.height);

  /* Rigid word: gravity, drag, cursor push, spin, collisions */
  const moveWord = (dt, h) => {
    const g = CONFIG.gravity * clamp((stillFor - .25) / CONFIG.gravityFadeIn, 0, 1);
    body.vx += cursor.dx * CONFIG.push;
    body.vy += cursor.dy * CONFIG.push + g * dt;

    // torque: cursor moving around the word's centre (2D cross product)
    const rx = cursor.x - body.x, ry = cursor.y - body.y;
    if (cursor.inside) body.va += (rx * cursor.dy - ry * cursor.dx) * CONFIG.spin / (rx * rx + ry * ry + 4e4) * 60;

    const drag = Math.exp(-CONFIG.air * dt);
    body.vx *= drag; body.vy *= drag; body.va *= Math.exp(-CONFIG.spinDrag * dt);
    const bottom0 = body.y + body.h * .22;
    body.x += body.vx * dt; body.y += body.vy * dt; body.a += body.va * dt;

    const half = body.w / 2;
    if (body.x < half) { body.x = half; body.vx *= -.3; }
    if (body.x > h.width - half) { body.x = h.width - half; body.vx *= -.3; }
    const top = ceiling(h) + body.h / 2;
    if (body.y < top) { body.y = top; body.vy *= -.3; }
    const floor = floorUnder(h, body.x, bottom0);
    if (body.y + body.h * .22 > floor) {   // landed: settle heavily, turn back to the resting angle
      body.y = floor - body.h * .22; body.vy *= -.1; body.vx *= .85;
      const rest = CONFIG.restTilt + 360 * Math.round((body.a - CONFIG.restTilt) / 360);
      body.va += (rest - body.a) * 8 * dt; body.va *= .9;
    }
  };

  /* Letters as a flock: cohesion, alignment, separation, and a pull towards the cursor */
  const flock = (dt, h) => {
    const n = letters.length, top = ceiling(h) + 20;
    const c = letters.reduce((s, l) => ({ x: s.x + l.x / n, y: s.y + l.y / n, vx: s.vx + l.vx / n, vy: s.vy + l.vy / n }), { x: 0, y: 0, vx: 0, vy: 0 });
    letters.forEach((l, i) => {
      let ax = (c.x - l.x) * 1.2 + (c.vx - l.vx) * 1.5 + (cursor.x - l.x) * 2.2;
      let ay = (c.y - l.y) * 1.2 + (c.vy - l.vy) * 1.5 + (cursor.y - l.y) * 2.2;
      letters.forEach((o, j) => {
        if (i === j) return;
        const dx = l.x - o.x, dy = l.y - o.y, d2 = dx * dx + dy * dy;
        if (d2 < 3600) { ax += dx * 9000 / (d2 + 50); ay += dy * 9000 / (d2 + 50); }
      });
      l.vx += ax * dt; l.vy += ay * dt;
      const sp = Math.hypot(l.vx, l.vy), s = clamp(sp, 280, 1100) / (sp || 1);
      l.vx *= s; l.vy *= s;
      l.x = clamp(l.x + l.vx * dt, 0, h.width); l.y = clamp(l.y + l.vy * dt, top, h.height);
      l.r += ((Math.atan2(l.vy, l.vx) * 57.3) * .25 - l.r) * .15;   // bank into the turn
    });
    return c;
  };

  const render = () => letters.forEach(l => {
    l.el.style.transform = `translate3d(${l.x}px, ${l.y}px, 0) translate(-50%, -50%) rotate(${l.r}deg)`;
  });

  const step = now => {
    const dt = Math.min(.033, (now - last) / 1000); last = now;
    const h = hero.getBoundingClientRect();
    cursor.speed = Math.hypot(cursor.dx, cursor.dy) / dt;
    if (cursor.speed > CONFIG.swarmSpeed) {
      if (swarmLeft <= 0) letters.forEach(l => { l.vx = body.vx + (Math.random() - .5) * 600; l.vy = body.vy + (Math.random() - .5) * 600; });
      swarmLeft = CONFIG.swarmTime;
    }

    if (swarmLeft > 0) {
      swarmLeft -= dt;
      const c = flock(dt, h);
      if (swarmLeft <= 0) {            // flock is done: the word re-forms where the flock is
        Object.assign(body, { x: c.x, y: c.y, vx: c.vx * .3, vy: c.vy * .3, va: 0 });
        regroup = 0;
      }
    } else {
      moveWord(dt, h);
      regroup = Math.min(1, regroup + dt * .9);            // soft at first, then rigid again
      const k = .06 + .94 * regroup ** 3;
      const cos = Math.cos(body.a / 57.3), sin = Math.sin(body.a / 57.3);
      letters.forEach(l => {
        const tx = body.x + l.ox * cos - l.oy * sin, ty = body.y + l.ox * sin + l.oy * cos;
        l.x += (tx - l.x) * k; l.y += (ty - l.y) * k;
        l.r += (body.a - l.r) * k;
      });
    }
    render();
    cursor.dx = cursor.dy = 0;
    stillFor += dt;
    if (!reduce) requestAnimationFrame(step);
  };

  const start = () => { measure(); place(); render(); last = performance.now(); requestAnimationFrame(step); };
  addEventListener("resize", () => { measure(); place(); });
  document.fonts ? document.fonts.ready.then(start) : start();
})();
