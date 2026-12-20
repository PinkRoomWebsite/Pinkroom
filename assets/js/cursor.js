/*
  Liquid cursor.

  The custom cursor is drawn with WebGL. When the mouse moves, the dot pulls
  out into a tail that narrows like a drop, and red and blue drift apart along
  it (velocity-based distortion with chromatic aberration). At rest it is the
  plain dot, over links the plain ring.

  main.js still moves the .cursor element and sets its classes (is-link,
  is-hidden); this file only reads them and hides the element. The canvas is
  white and multiplies onto the page, so white means "no change" and the
  cursor works on every background. Without WebGL, on touch screens or with
  reduced motion the plain cursor stays. Every tuning value lives in CONFIG.
*/
(() => {
  const cur = document.querySelector(".cursor");
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!cur || !fine || reduce) return;

  const CONFIG = {
    dot: 5,          // dot radius (px), as in style.css
    ring: 17,        // ring radius over links (px)
    stroke: 1,       // ring line width (px)
    head: 0.35,      // how fast the head follows the mouse (0–1 per frame)
    tail: 0.16,      // how fast the tail follows the head; lower = longer tail
    maxTail: 140,    // longest tail (px)
    thin: 0.6,       // how much the tail narrows (0 = straight, 1 = to a point)
    split: 0.07,     // RGB split at the tail end, as a share of the tail length
    morph: 0.18,     // dot ↔ ring speed (0–1 per frame)
  };

  const canvas = document.createElement("canvas");
  canvas.className = "cursor-fx";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return;

  /* ---------- shaders: one triangle over the screen, the shape is a distance field ---------- */
  const VERT = `
    attribute vec2 aPos;
    void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;
  const FRAG = `
    precision highp float;
    uniform vec2 uHead, uTail, uSplit;
    uniform float uDpr, uRadius, uThin, uRing, uStroke;
    uniform vec3 uInk;

    // distance to a capsule that is ra wide at a and rb wide at b (after Inigo Quilez)
    float capsule(vec2 p, vec2 a, vec2 b, float ra, float rb) {
      p -= a; b -= a;
      float h = dot(b, b), d = ra - rb;
      if (h <= d * d + 0.01) return length(p) - ra;      // tail still inside the head
      vec2 q = vec2(abs(dot(p, vec2(b.y, -b.x))), dot(p, b)) / h;
      vec2 c = vec2(sqrt(h - d * d), d);
      float k = c.x * q.y - c.y * q.x;
      if (k < 0.0) return sqrt(h * dot(q, q)) - ra;
      if (k > c.x) return sqrt(h * (q.x * q.x + (q.y - 1.0) * (q.y - 1.0))) - rb;
      return dot(c, q) - ra;
    }
    // how much of this pixel the cursor covers, with the tail end moved by o
    // (the head stays in place, so the colours only fan out along the tail)
    float cover(vec2 p, vec2 o) {
      float stretch = clamp(length(uHead - uTail) / (uRadius * 6.0), 0.0, 1.0);
      float d = capsule(p, uHead, uTail + o, uRadius, uRadius * (1.0 - uThin * stretch));
      d = mix(d, abs(d) - uStroke * 0.5, uRing);         // dot or ring
      return 1.0 - smoothstep(-0.6, 0.6, d);
    }
    void main() {
      vec2 p = gl_FragCoord.xy / uDpr;
      vec3 c = vec3(cover(p, uSplit), cover(p, vec2(0.0)), cover(p, -uSplit));
      gl_FragColor = vec4(1.0 - c * (1.0 - uInk), 1.0);  // white = page shows through (multiply)
    }`;

  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  const u = {};
  ["uHead", "uTail", "uSplit", "uDpr", "uRadius", "uThin", "uRing", "uStroke", "uInk"].forEach(n => u[n] = gl.getUniformLocation(prog, n));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.uniform1f(u.uThin, CONFIG.thin);
  gl.uniform1f(u.uStroke, CONFIG.stroke);
  gl.enable(gl.SCISSOR_TEST);   // only the pixels around the cursor are redrawn
  gl.clearColor(1, 1, 1, 1);

  document.body.append(canvas);
  document.documentElement.classList.add("has-cursor-fx");

  /* ---------- state ---------- */
  const mouse = { x: -100, y: -100 }, head = { ...mouse }, tail = { ...mouse };
  let ring = 0, dpr = 1, last = null, running = false;

  const ink = () => {
    const hex = getComputedStyle(document.body).getPropertyValue("--ink").trim().match(/\w\w/g);
    return hex ? hex.map(h => parseInt(h, 16) / 255) : [0, 0, 0];
  };
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(u.uDpr, dpr);
    gl.scissor(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT);
    last = null; wake();
  };
  // screen box (in device pixels, y up) around head and tail
  const box = (r, pad = 4) => {
    const x0 = Math.min(head.x, tail.x) - r - pad, x1 = Math.max(head.x, tail.x) + r + pad;
    const y0 = Math.min(head.y, tail.y) - r - pad, y1 = Math.max(head.y, tail.y) + r + pad;
    return [x0 * dpr, (innerHeight - y1) * dpr, x1 * dpr, (innerHeight - y0) * dpr];
  };

  const frame = () => {
    head.x += (mouse.x - head.x) * CONFIG.head; head.y += (mouse.y - head.y) * CONFIG.head;
    tail.x += (head.x - tail.x) * CONFIG.tail; tail.y += (head.y - tail.y) * CONFIG.tail;
    let dx = head.x - tail.x, dy = head.y - tail.y;
    const len = Math.hypot(dx, dy);
    if (len > CONFIG.maxTail) {                       // cap the tail, keep its direction
      tail.x = head.x - dx / len * CONFIG.maxTail; tail.y = head.y - dy / len * CONFIG.maxTail;
      dx = head.x - tail.x; dy = head.y - tail.y;
    }
    const linked = cur.classList.contains("is-link"), hidden = cur.classList.contains("is-hidden");
    ring += ((linked ? 1 : 0) - ring) * CONFIG.morph;
    const r = hidden ? -10 : CONFIG.dot + (CONFIG.ring - CONFIG.dot) * ring;

    // clear where the cursor was and draw where it is now
    const now = box(Math.max(r, 0) + CONFIG.split * CONFIG.maxTail);
    const area = last ? [Math.min(now[0], last[0]), Math.min(now[1], last[1]), Math.max(now[2], last[2]), Math.max(now[3], last[3])] : now;
    last = now;
    gl.scissor(Math.floor(area[0]), Math.floor(area[1]), Math.ceil(area[2] - area[0]) + 1, Math.ceil(area[3] - area[1]) + 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.uHead, head.x, innerHeight - head.y);
    gl.uniform2f(u.uTail, tail.x, innerHeight - tail.y);
    gl.uniform2f(u.uSplit, dy * CONFIG.split, dx * CONFIG.split); // across the tail: red on one side, blue on the other
    gl.uniform1f(u.uRadius, r);
    gl.uniform1f(u.uRing, ring);
    gl.uniform3fv(u.uInk, ink());
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // keep drawing only while something moves
    const still = Math.hypot(mouse.x - tail.x, mouse.y - tail.y) < .2 && Math.abs(ring - (linked ? 1 : 0)) < .002;
    running = !still;
    if (running) requestAnimationFrame(frame);
  };
  const wake = () => { if (!running) { running = true; requestAnimationFrame(frame); } };

  addEventListener("pointermove", e => {
    if (mouse.x < 0) { head.x = tail.x = e.clientX; head.y = tail.y = e.clientY; } // first move: start at the mouse
    mouse.x = e.clientX; mouse.y = e.clientY; wake();
  }, { passive: true });
  // link, hidden and the "dare" pink change through classes: redraw when they do
  new MutationObserver(wake).observe(cur, { attributeFilter: ["class"] });
  new MutationObserver(wake).observe(document.body, { attributeFilter: ["class"] });
  addEventListener("resize", resize);
  resize();
})();
