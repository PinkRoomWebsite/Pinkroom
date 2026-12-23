/*
  The logo at the end of the home page, built from loose pink grains.
  They are dense on one side and fray on the other. The mouse (or a finger) pushes them
  aside, and they settle back. Nothing is calculated while they lie still.
*/
(() => {
  const canvas = document.querySelector("[data-grains]");
  if (!canvas) return;

  const CONFIG = {
    density: .42,   // grains per px² of ink, on average
    most: 18000,    // never more than this
    size: [.7, 1.9], // px, smallest and largest grain
    fray: .05,      // how far grains stray on the thin side, share of the logo
    reach: .16,     // radius of the push, share of the logo
    push: 9,        // how much of the mouse's speed the grains take on
    pull: 26,       // strength of the way back
    drag: 6.5,      // lower = they drift for longer
  };
  const MARGIN = 1 / 7; // the canvas is 140 % of the logo, see .foot__mark in style.css
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ctx = canvas.getContext("2d");
  const colour = getComputedStyle(canvas).getPropertyValue("--pink").trim();
  const logo = new Image();

  let grains = [], side = 0, last = 0;
  const mouse = { x: 0, y: 0, vx: 0, vy: 0, at: 0 };

  const normal = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

  // spread the grains over the lines of the logo
  const scatter = () => {
    const S = 480, c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
    c.width = c.height = S;
    g.drawImage(logo, 0, 0, S, S);
    const ink = g.getImageData(0, 0, S, S).data;
    let inked = 0;
    for (let i = 3; i < ink.length; i += 4) if (ink[i] > 127) inked++;
    const wanted = Math.min(CONFIG.most, inked / S / S * side * side * CONFIG.density);
    const left = canvas.clientWidth * MARGIN;
    grains = [];
    for (let tries = 0; grains.length < wanted && tries < wanted * 60; tries++) {
      const u = Math.random(), v = Math.random();
      if (ink[((v * S | 0) * S + (u * S | 0)) * 4 + 3] < 128) continue;
      // thin at the top left, dense at the bottom right, with a slow wave so the edge is not a straight line
      const dense = Math.min(1, Math.max(.08, (u + v) * .95 - .3 + .2 * Math.sin(u * 7 + v * 3)));
      if (Math.random() > dense) continue;
      const stray = side * (.004 + CONFIG.fray * (1 - dense) ** 2);
      const x = left + u * side + normal() * stray, y = left + v * side + normal() * stray;
      const [min, max] = CONFIG.size;
      grains.push({ x, y, homeX: x, homeY: y, vx: 0, vy: 0, size: min + (max - min) * Math.random() ** 2, loose: .5 + Math.random() });
    }
  };

  const draw = () => {
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    ctx.fillStyle = colour;
    for (const p of grains) ctx.fillRect(p.x, p.y, p.size, p.size);
  };

  const move = now => {
    const dt = Math.min(.032, (now - last) / 1000);
    const reach = side * CONFIG.reach, slow = Math.exp(-CONFIG.drag * dt);
    const pushing = now - mouse.at < 60;
    let moving = pushing;
    last = now;
    for (const p of grains) {
      if (pushing) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < reach) {
          const k = (1 - d / reach) ** 2 * CONFIG.push * p.loose * dt, away = Math.hypot(mouse.vx, mouse.vy) / (d + 1);
          p.vx += (mouse.vx + dx * away) * k;
          p.vy += (mouse.vy + dy * away) * k;
        }
      }
      p.vx = (p.vx + (p.homeX - p.x) * CONFIG.pull * dt) * slow;
      p.vy = (p.vy + (p.homeY - p.y) * CONFIG.pull * dt) * slow;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (Math.abs(p.vx) + Math.abs(p.vy) > 1 || Math.abs(p.homeX - p.x) + Math.abs(p.homeY - p.y) > .3) moving = true;
    }
    draw();
    if (moving) requestAnimationFrame(move);
    else last = 0;
  };

  const push = e => {
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const dt = (e.timeStamp - mouse.at) / 1000;
    // the first contact has no speed yet; very fast flicks are capped
    const speed = to => dt > 0 && dt < .1 ? Math.max(-1600, Math.min(1600, to / dt)) : 0;
    Object.assign(mouse, { vx: speed(x - mouse.x), vy: speed(y - mouse.y), x, y, at: e.timeStamp });
    if (!last) { last = performance.now(); requestAnimationFrame(move); }
  };

  const fit = () => {
    const width = canvas.clientWidth, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!logo.naturalWidth || !width || side === width * (1 - 2 * MARGIN)) return;
    side = width * (1 - 2 * MARGIN);
    canvas.width = canvas.height = Math.round(width * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scatter();
    draw();
  };

  logo.onload = () => {
    fit();
    new ResizeObserver(fit).observe(canvas);
    if (!reduce) canvas.parentElement.addEventListener("pointermove", push, { passive: true });
  };
  logo.src = canvas.dataset.grains;
})();
