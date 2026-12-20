/*
  Liquid hover image for the index (mouse only).

  The hovered project's photo follows the cursor. While it moves, its back
  edge lags behind, so the photo pulls into a soft tail that narrows like a
  drop, and the red and blue channels drift apart towards the end of the tail
  (velocity-based distortion with chromatic aberration).

  How it works: the photo is a finely divided plane drawn with plain WebGL.
  The vertex shader moves every point of the plane against the direction of
  travel, more the further back it sits. The fragment shader samples red,
  green and blue at slightly different places. No library.

  Without WebGL, on touch screens or with reduced motion this file does
  nothing and the blurred index background works as before.
  Every tuning value lives in CONFIG.
*/
(() => {
  const list = document.querySelector("[data-index]");
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!list || !fine || reduce) return;

  const CONFIG = {
    width: 0.2,      // photo width as a share of the viewport width…
    maxWidth: 340,   // …but never wider than this (px)
    ratio: 4 / 5,    // width / height of the photo
    follow: 0.16,    // how fast the photo catches up with the cursor (0–1 per frame)
    stretch: 1.2,    // tail length relative to the distance the photo lags behind
    maxLag: 0.9,     // tail is capped at this many photo heights
    narrow: 0.5,     // how much the tail narrows (0 = straight, 1 = to a point)
    split: 0.03,     // RGB split at the end of the tail (in photo sizes)
    fade: 0.3,       // how much the tail fades into the paper
    crop: 0.96,      // trims the outer edge of the photo (scan borders)
    swap: 0.12,      // crossfade speed between two projects (0–1 per frame)
    grid: 40,        // plane subdivisions per side; more = smoother bends
  };

  const canvas = document.createElement("canvas");
  canvas.className = "liquid";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return;
  list.before(canvas);

  /* ---------- shaders ---------- */
  const VERT = `
    attribute vec2 aPos;          // plane point, -0.5 … 0.5
    uniform vec2 uView, uCenter, uSize, uLag;
    uniform float uShow, uStretch, uNarrow;
    varying vec2 vUv;
    varying float vTail;
    void main() {
      float lag = length(uLag);
      vec2 dir = lag > 0.01 ? uLag / lag : vec2(0.0);   // direction of travel
      vec2 side = vec2(-dir.y, dir.x);
      vec2 p = aPos * uSize * mix(0.8, 1.0, uShow);
      // 0 at the leading edge, 1 at the trailing edge; squared for a soft, liquid bend.
      // The middle lags more than the sides, so the back pulls out round, like a drop.
      float back = clamp(0.5 - dot(aPos, dir), 0.0, 1.0);
      float across = dot(aPos, side);
      float tail = back * back * (1.0 - 1.6 * across * across);
      p -= side * dot(p, side) * tail * uNarrow * min(lag / uSize.y, 1.0);
      p -= uLag * uStretch * tail;
      vec2 clip = (uCenter + p) / uView * 2.0 - 1.0;
      gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
      vUv = aPos + 0.5;          // texture rows run top to bottom, like the screen
      vTail = tail * min(lag / uSize.y, 1.0);
    }`;
  const FRAG = `
    precision highp float;   // same as the vertex shader, which shares uShow
    uniform sampler2D uFrom, uTo;
    uniform vec2 uCoverFrom, uCoverTo, uSplit;
    uniform vec3 uPaper;
    uniform float uMix, uShow, uFade;
    varying vec2 vUv;
    varying float vTail;
    // photo colour at uv ("object-fit: cover"); paper outside the photo
    vec3 photo(vec2 uv) {
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return uPaper;
      vec3 a = texture2D(uFrom, (uv - 0.5) * uCoverFrom + 0.5).rgb;
      vec3 b = texture2D(uTo, (uv - 0.5) * uCoverTo + 0.5).rgb;
      return mix(a, b, uMix);
    }
    void main() {
      vec2 o = uSplit * vTail;
      vec3 c = vec3(photo(vUv + o).r, photo(vUv).g, photo(vUv - o).b);
      float a = uShow * (1.0 - vTail * uFade);
      gl_FragColor = vec4(c * a, a);
    }`;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
  gl.useProgram(prog);
  const u = {};
  ["uView", "uCenter", "uSize", "uLag", "uShow", "uStretch", "uNarrow", "uFrom", "uTo",
   "uCoverFrom", "uCoverTo", "uSplit", "uPaper", "uMix", "uFade"].forEach(n => u[n] = gl.getUniformLocation(prog, n));

  /* ---------- plane: a grid of triangles ---------- */
  const n = CONFIG.grid, pts = [], idx = [];
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) pts.push(x / n - .5, y / n - .5);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * (n + 1) + x;
    idx.push(i, i + 1, i + n + 1, i + 1, i + n + 2, i + n + 1);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const paper = getComputedStyle(document.documentElement).getPropertyValue("--paper").trim().match(/\w\w/g);
  gl.uniform3fv(u.uPaper, paper ? paper.map(h => parseInt(h, 16) / 255) : [1, 1, 1]);
  gl.uniform1f(u.uStretch, CONFIG.stretch);
  gl.uniform1f(u.uNarrow, CONFIG.narrow);
  gl.uniform1f(u.uFade, CONFIG.fade);
  gl.uniform1i(u.uFrom, 0);
  gl.uniform1i(u.uTo, 1);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  /* ---------- photos as textures, loaded on first hover ---------- */
  const textures = new Map();
  const load = src => {
    if (textures.has(src)) return textures.get(src);
    const t = { tex: gl.createTexture(), aspect: 1, ready: false };
    textures.set(src, t);
    const img = new Image();
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      t.aspect = img.naturalWidth / img.naturalHeight;
      t.ready = true;
      wake();
    };
    img.src = src;
    return t;
  };
  // uv scale that crops the photo to the plane, like object-fit: cover, minus a thin edge
  const cover = t => (t.aspect > CONFIG.ratio ? [CONFIG.ratio / t.aspect, 1] : [1, t.aspect / CONFIG.ratio]).map(v => v * CONFIG.crop);

  /* ---------- state ---------- */
  const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
  const pos = { ...mouse };
  let from = null, to = null, mix = 1, show = 0, active = false, running = false;

  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
    wake();
  };

  const frame = () => {
    pos.x += (mouse.x - pos.x) * CONFIG.follow;
    pos.y += (mouse.y - pos.y) * CONFIG.follow;
    show += ((active && to && to.ready ? 1 : 0) - show) * .14;
    if (to && to.ready) mix = Math.min(1, mix + CONFIG.swap);

    const w = Math.min(innerWidth * CONFIG.width, CONFIG.maxWidth), h = w / CONFIG.ratio;
    let lx = mouse.x - pos.x, ly = mouse.y - pos.y;
    const lag = Math.hypot(lx, ly), cap = h * CONFIG.maxLag / CONFIG.stretch;
    if (lag > cap) { lx *= cap / lag; ly *= cap / lag; }

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (to && to.ready) {
      const a = from && from.ready ? from : to;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.tex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, to.tex);
      gl.uniform2f(u.uView, innerWidth, innerHeight);
      gl.uniform2f(u.uCenter, pos.x, pos.y);
      gl.uniform2f(u.uSize, w, h);
      gl.uniform2f(u.uLag, lx, ly);
      gl.uniform2f(u.uSplit, -lx / lag * CONFIG.split || 0, -ly / lag * CONFIG.split || 0);
      gl.uniform2fv(u.uCoverFrom, cover(a));
      gl.uniform2fv(u.uCoverTo, cover(to));
      gl.uniform1f(u.uMix, mix);
      gl.uniform1f(u.uShow, show);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    }
    // keep drawing only while something moves
    const still = lag < .3 && mix === 1 && Math.abs(show - (active ? 1 : 0)) < .002;
    running = !still;
    if (running) requestAnimationFrame(frame);
  };
  const wake = () => { if (!running) { running = true; requestAnimationFrame(frame); } };

  /* ---------- events ---------- */
  addEventListener("pointermove", e => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (active) wake();
  }, { passive: true });
  list.addEventListener("mouseover", e => {
    const row = e.target.closest(".index__row[data-thumb]");
    if (!row) return;
    const next = load(row.dataset.thumb);
    if (!active && show < .05) { pos.x = mouse.x; pos.y = mouse.y; } // appear at the cursor, not fly in
    active = true;
    if (next !== to) { from = to; to = next; mix = from ? 0 : 1; }
    wake();
  });
  const hide = () => { active = false; wake(); };
  list.addEventListener("mouseleave", hide);
  // scrolling can carry the list away from a resting cursor without a mouseleave
  addEventListener("scroll", () => { if (active && !list.matches(":hover")) hide(); }, { passive: true });
  addEventListener("resize", resize);
  resize();
})();
