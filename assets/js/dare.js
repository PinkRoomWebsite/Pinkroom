/*
  "We dare." — the floating word in the hero.

  The word is a rigid body under moon gravity:
  - Hover and move  → the word is carried along a little with the cursor's motion.
  - Press and drag  → the cursor becomes its anchor point. The word hangs from the spot you
                      grabbed and swings / turns around it like a pendulum.
  - Let go          → it keeps its speed and spin and flies on in a slow, lunar arc,
                      until it lands on the PINK ROOM wordmark and settles.

  Every tuning value lives in CONFIG. No dependencies.
*/
(() => {
  const hero = document.querySelector("[data-hero]");
  const word = document.querySelector("[data-dare]");
  if (!hero || !word) return;

  const CONFIG = {
    gravity: 320,        // px/s² — roughly "moon": slow, long arcs
    air: 0.35,           // linear drag in flight (1/s); low, so a throw carries on
    spinDrag: 0.6,       // angular drag in flight (1/s)
    swingDamping: 0.985, // per frame while held; < 1 calms the pendulum
    swingGravity: 1400,  // px/s² while held, so the hanging swing feels weighty
    push: 1.6,           // how much plain cursor movement carries the word
    restTilt: -4,        // deg, angle when lying on the wordmark
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const RAD = Math.PI / 180;
  const floors = [...document.querySelectorAll(".wordmark .mask")]; // masks never move; their letters slide in on load
  const header = hero.querySelector(".hero__top");

  // x, y = centre of the word in hero coordinates; a = angle in degrees
  const body = { x: 0, y: 0, vx: 0, vy: 0, a: CONFIG.restTilt, va: 0, w: 0, h: 0 };
  const cursor = { x: 0, y: 0, dx: 0, dy: 0, inside: false };
  let grab = null;   // while held: { len, rod, px, py } (pendulum state)
  let last = performance.now();

  const local = e => { const h = hero.getBoundingClientRect(); return { x: e.clientX - h.left, y: e.clientY - h.top }; };
  const ceiling = h => (header ? header.getBoundingClientRect().bottom - h.top : 0) + 12;

  const place = () => {                      // lie on the right end of ROOM
    body.w = word.offsetWidth; body.h = word.offsetHeight;
    const h = hero.getBoundingClientRect(), r = floors[floors.length - 1].getBoundingClientRect();
    body.x = r.right - h.left - body.w / 2;
    body.y = r.top - h.top - body.h * .22;
    body.vx = body.vy = body.va = 0;
  };

  /* ---- input ---- */
  hero.addEventListener("pointermove", e => {
    const p = local(e);
    if (cursor.inside && !grab) { cursor.dx += p.x - cursor.x; cursor.dy += p.y - cursor.y; }
    Object.assign(cursor, p, { inside: true });
  });
  hero.addEventListener("pointerleave", () => cursor.inside = false);

  word.addEventListener("pointerdown", e => {
    e.preventDefault();
    word.setPointerCapture(e.pointerId);
    const p = local(e);
    Object.assign(cursor, p, { inside: true });
    const dx = body.x - p.x, dy = body.y - p.y;
    grab = { len: Math.max(20, Math.hypot(dx, dy)), rod: Math.atan2(dy, dx), px: body.x, py: body.y };
    word.classList.add("is-held");
  });
  const release = () => {
    grab = null;
    word.classList.remove("is-held");
  };
  word.addEventListener("pointerup", release);
  word.addEventListener("pointercancel", release);
  word.addEventListener("pointermove", e => { if (grab) Object.assign(cursor, local(e)); });

  /* ---- physics ---- */
  // top edge of the wordmark line under the word (or the hero's bottom)
  const floorUnder = (h, bottom) => floors.reduce((top, el) => {
    const r = el.getBoundingClientRect(), l = r.left - h.left, t = r.top - h.top;
    const over = body.x + body.w * .2 > l && body.x - body.w * .2 < l + r.width;
    return over && bottom <= t + 1 ? Math.min(top, t) : top;
  }, h.height);

  // held: Verlet pendulum. The centre swings on a rigid rod from the cursor,
  // and the word turns by exactly as much as the rod does.
  const swing = dt => {
    const nx = body.x + (body.x - grab.px) * CONFIG.swingDamping;
    const ny = body.y + (body.y - grab.py) * CONFIG.swingDamping + CONFIG.swingGravity * dt * dt;
    const rod = Math.atan2(ny - cursor.y, nx - cursor.x);
    grab.px = body.x; grab.py = body.y;
    body.x = cursor.x + Math.cos(rod) * grab.len;
    body.y = cursor.y + Math.sin(rod) * grab.len;
    const turn = Math.atan2(Math.sin(rod - grab.rod), Math.cos(rod - grab.rod)) / RAD; // wrapped to ±180°
    grab.rod = rod;
    body.a += turn;
    body.va = turn / dt;                      // remembered for the throw
    body.vx = (body.x - grab.px) / dt;
    body.vy = (body.y - grab.py) / dt;
  };

  // free: moon gravity, light drag, walls and a soft landing on the wordmark
  const fly = (dt, h) => {
    body.vx += cursor.dx * CONFIG.push;
    body.vy += cursor.dy * CONFIG.push + CONFIG.gravity * dt;
    const drag = Math.exp(-CONFIG.air * dt);
    body.vx *= drag; body.vy *= drag; body.va *= Math.exp(-CONFIG.spinDrag * dt);
    const bottom0 = body.y + body.h * .22;
    body.x += body.vx * dt; body.y += body.vy * dt; body.a += body.va * dt;

    const half = body.w / 2, top = ceiling(h) + body.h / 2;
    if (body.x < half) { body.x = half; body.vx *= -.4; }
    if (body.x > h.width - half) { body.x = h.width - half; body.vx *= -.4; }
    if (body.y < top) { body.y = top; body.vy *= -.4; }
    const floor = floorUnder(h, bottom0);
    if (body.y + body.h * .22 > floor) {      // landed: little bounce, friction, turn back upright
      body.y = floor - body.h * .22; body.vy *= -.15; body.vx *= .9;
      const rest = CONFIG.restTilt + 360 * Math.round((body.a - CONFIG.restTilt) / 360);
      body.va += (rest - body.a) * 10 * dt; body.va *= .88;
    }
  };

  const step = now => {
    const dt = Math.min(.033, (now - last) / 1000) || .016; last = now;
    if (grab) swing(dt); else fly(dt, hero.getBoundingClientRect());
    cursor.dx = cursor.dy = 0;
    word.style.transform = `translate3d(${body.x - body.w / 2}px, ${body.y - body.h / 2}px, 0) rotate(${body.a}deg)`;
    if (!reduce) requestAnimationFrame(step);
  };

  const start = () => { place(); last = performance.now(); step(last); };
  addEventListener("resize", place);
  document.fonts ? document.fonts.ready.then(start) : start();
})();
