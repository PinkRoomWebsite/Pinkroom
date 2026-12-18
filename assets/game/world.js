/*
  Builds the world of the ride from the map in salzburg.js:
  terrain with contour lines, the Salzach, houses, landmarks and forest.
  Everything is drawn like the website: ink outlines on paper.

  Units: metres. x points east, z points south, y up.
*/
import * as THREE from "./vendor/three.min.js";
import { AREA, RIVER, TOWNS, LANDMARKS, START } from "./salzburg.js";

export const PAPER = new THREE.Color(0xf6f3ec);
export const INK = new THREE.Color(0x151515);
export const FOG = { near: 250, far: 3200 };

const SIZE = AREA.widthKm * 1000 * AREA.scale; // world width and depth
const N = AREA.grid;
const CELL = SIZE / (N - 1);
const LIGHT = new THREE.Vector3(-0.5, 0.8, -0.3).normalize(); // soft light from the north-west

/* ---------- Small helpers ---------- */

// Same random numbers on every visit, so the world never changes.
function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Latitude / longitude to world x, z.
function toWorld([lat, lon]) {
  return {
    x: ((lon - AREA.west) / (AREA.east - AREA.west) - 0.5) * SIZE,
    z: ((AREA.north - lat) / (AREA.north - AREA.south) - 0.5) * SIZE
  };
}

const real = metres => metres * AREA.scale; // real-world metres to world metres

function distToSegment(px, pz, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (pz - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - a.x - t * dx, pz - a.z - t * dz);
}

/* ---------- Sketch: collects solids and draws them as one mesh + one set of lines ---------- */

class Sketch {
  constructor() {
    this.fill = [];   // triangle positions
    this.shade = [];  // vertex colours (paper, lightly shaded)
    this.lines = [];  // line segment positions
    this.prepared = new WeakMap();
    this.m = new THREE.Matrix4();
    this.nm = new THREE.Matrix3();
    this.v = new THREE.Vector3();
  }

  // Each base geometry is turned into triangles + outline edges once, then reused.
  prepare(geo) {
    let p = this.prepared.get(geo);
    if (!p) {
      const tri = geo.index ? geo.toNonIndexed() : geo;
      tri.computeVertexNormals();
      p = {
        pos: tri.attributes.position.array,
        nor: tri.attributes.normal.array,
        edges: new THREE.EdgesGeometry(geo, 25).attributes.position.array
      };
      this.prepared.set(geo, p);
    }
    return p;
  }

  // Add a geometry placed at (x, y, z), turned by rotY, stretched by (sx, sy, sz).
  add(geo, x, y, z, rotY = 0, sx = 1, sy = 1, sz = 1, outline = true) {
    const p = this.prepare(geo);
    const { m, nm, v } = this;
    m.makeRotationY(rotY).scale(v.set(sx, sy, sz)).setPosition(x, y, z);
    nm.getNormalMatrix(m);
    for (let i = 0; i < p.pos.length; i += 3) {
      v.fromArray(p.pos, i).applyMatrix4(m);
      this.fill.push(v.x, v.y, v.z);
      const light = v.fromArray(p.nor, i).applyMatrix3(nm).normalize().dot(LIGHT);
      const k = 0.9 + 0.1 * light;
      this.shade.push(PAPER.r * k, PAPER.g * k, PAPER.b * k);
    }
    if (outline) this.outline(p.edges, m);
  }

  outline(edges, m = this.m) {
    for (let i = 0; i < edges.length; i += 3) {
      this.v.fromArray(edges, i).applyMatrix4(m);
      this.lines.push(this.v.x, this.v.y, this.v.z);
    }
  }

  line(points) {
    for (let i = 1; i < points.length; i++) this.lines.push(...points[i - 1], ...points[i]);
  }

  build() {
    const fillGeo = new THREE.BufferGeometry();
    fillGeo.setAttribute("position", new THREE.Float32BufferAttribute(this.fill, 3));
    fillGeo.setAttribute("color", new THREE.Float32BufferAttribute(this.shade, 3));
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(this.lines, 3));
    return [
      new THREE.Mesh(fillGeo, new THREE.MeshBasicMaterial({
        vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
      })),
      new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: INK }))
    ];
  }
}

// Base shapes, all 1 × 1 × 1 and standing on y = 0.
const SHAPES = {
  box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  roof: gableRoof(),
  pyramid: new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0),
  cone: new THREE.ConeGeometry(0.5, 1, 6, 1).translate(0, 0.5, 0),
  tree: new THREE.ConeGeometry(0.5, 1, 5, 1, true).translate(0, 0.5, 0),
  tower: new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 1).translate(0, 0.5, 0),
  dome: new THREE.SphereGeometry(0.5, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2)
};

// Triangular prism: ridge along x, 1 wide, 1 deep, 1 high.
function gableRoof() {
  const g = new THREE.BufferGeometry();
  const a = [-0.5, 0, -0.5], b = [0.5, 0, -0.5], c = [0.5, 0, 0.5], d = [-0.5, 0, 0.5];
  const e = [-0.5, 1, 0], f = [0.5, 1, 0];
  const tris = [a, e, f, a, f, b, d, c, f, d, f, e, a, d, e, b, f, c, a, b, c, a, c, d];
  g.setAttribute("position", new THREE.Float32BufferAttribute(tris.flat(), 3));
  return g;
}

/* ---------- Collision boxes, sorted into a grid so only nearby ones are checked ---------- */

class Colliders {
  constructor(cell = 40) {
    this.cell = cell;
    this.grid = new Map();
  }
  key(ix, iz) { return ix * 100000 + iz; }

  // Box centred at x, z with half sizes hx, hz, turned by rot, from y0 up to y1.
  add(x, z, hx, hz, rot, y0, y1) {
    const box = { x, z, hx, hz, c: Math.cos(rot), s: Math.sin(rot), y0, y1 };
    const r = Math.hypot(hx, hz), k = this.cell;
    for (let ix = Math.floor((x - r) / k); ix <= Math.floor((x + r) / k); ix++)
      for (let iz = Math.floor((z - r) / k); iz <= Math.floor((z + r) / k); iz++) {
        const id = this.key(ix, iz);
        if (!this.grid.has(id)) this.grid.set(id, []);
        this.grid.get(id).push(box);
      }
  }

  // Pushes a circle (the bike) out of any box it overlaps. Returns the push direction or null.
  resolve(p, radius, y) {
    const list = this.grid.get(this.key(Math.floor(p.x / this.cell), Math.floor(p.z / this.cell)));
    if (!list) return null;
    let hit = null;
    for (const b of list) {
      if (y > b.y1 || y < b.y0 - 2) continue;
      // into the box's own axes
      const dx = p.x - b.x, dz = p.z - b.z;
      const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c;
      const cx = Math.max(-b.hx, Math.min(b.hx, lx)), cz = Math.max(-b.hz, Math.min(b.hz, lz));
      let nx = lx - cx, nz = lz - cz, d = Math.hypot(nx, nz);
      if (d >= radius) continue;
      if (d === 0) { // centre inside: leave by the nearest side
        const ex = b.hx - Math.abs(lx), ez = b.hz - Math.abs(lz);
        if (ex < ez) { nx = Math.sign(lx) || 1; nz = 0; d = -ex; } else { nx = 0; nz = Math.sign(lz) || 1; d = -ez; }
      } else { nx /= d; nz /= d; }
      const push = radius - d;
      const wx = nx * b.c + nz * b.s, wz = -nx * b.s + nz * b.c; // back to world axes
      p.x += wx * push; p.z += wz * push;
      hit = { x: wx, z: wz };
    }
    return hit;
  }
}

/* ---------- The world ---------- */

// The height map is a PNG: height in metres = red * 256 + green.
export async function loadWorld(heightUrl) {
  const res = await fetch(heightUrl);
  if (!res.ok) throw new Error(`Could not load ${heightUrl}`);
  const img = await createImageBitmap(await res.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const ctx = new OffscreenCanvas(img.width, img.height).getContext("2d");
  ctx.drawImage(img, 0, 0);
  const px = ctx.getImageData(0, 0, img.width, img.height).data;
  return new World(Uint16Array.from({ length: img.width * img.height }, (_, i) => px[i * 4] * 256 + px[i * 4 + 1]));
}

class World {
  constructor(raw) {
    this.size = SIZE;
    this.heights = Float32Array.from(raw, h => (h - AREA.sea) * AREA.scale);
    this.rand = random(1984);
    this.sketch = new Sketch();
    this.colliders = new Colliders();
    this.keepClear = []; // capsules { a, b, r } where no house or tree may stand

    const s = toWorld(START.at), t = toWorld(START.lookAt);
    this.start = { x: s.x, z: s.z, yaw: Math.atan2(-(t.x - s.x), -(t.z - s.z)) };
    this.keepClear.push({ a: s, b: s, r: 18 });

    // Names shown while riding: landmarks first (small areas), then towns.
    this.places = [...LANDMARKS, ...TOWNS]
      .map(p => ({ name: p.name, ...toWorld(p.at), r: real(p.radius || p.clear * 1.6) }))
      .sort((a, b) => a.r - b.r);

    this.river = this.carveRiver();
    this.group = new THREE.Group();
    this.group.add(this.terrainMesh(), ...this.riverMeshes());
    LANDMARKS.forEach(l => this.landmark(l));
    TOWNS.forEach(t => this.town(t));
    this.forest();
    this.group.add(...this.sketch.build());
    this.sketch = null; // free the build arrays
  }

  /* Height of the ground at x, z. Uses the same two triangles per cell as the terrain mesh,
     so the bike sits exactly on what you see. */
  ground(x, z) {
    const gx = Math.max(0, Math.min(N - 1.001, x / CELL + (N - 1) / 2));
    const gz = Math.max(0, Math.min(N - 1.001, z / CELL + (N - 1) / 2));
    const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;
    const h = this.heights, i = iz * N + ix;
    const a = h[i], b = h[i + N], c = h[i + N + 1], d = h[i + 1];
    return fx + fz < 1 ? a + (d - a) * fx + (b - a) * fz : c + (b - c) * (1 - fx) + (d - c) * (1 - fz);
  }

  altitude(y) { return y / AREA.scale + AREA.sea; } // world height to real metres above sea

  placeAt(x, z) {
    const p = this.places.find(p => Math.hypot(p.x - x, p.z - z) < p.r);
    return p ? p.name : "Salzburger Land";
  }

  steepness(x, z) {
    const e = CELL;
    return Math.hypot(this.ground(x + e, z) - this.ground(x - e, z), this.ground(x, z + e) - this.ground(x, z - e)) / (2 * e);
  }

  isClear(x, z, margin = 0) {
    return this.keepClear.every(c => distToSegment(x, z, c.a, c.b) > c.r + margin);
  }

  /* ---------- Terrain: paper with contour lines, like the topo lines in the logo ---------- */

  terrainMesh() {
    const pos = new Float32Array(N * N * 3);
    for (let iz = 0, k = 0; iz < N; iz++)
      for (let ix = 0; ix < N; ix++, k++) {
        pos[k * 3] = (ix / (N - 1) - 0.5) * SIZE;
        pos[k * 3 + 1] = this.heights[k];
        pos[k * 3 + 2] = (iz / (N - 1) - 0.5) * SIZE;
      }
    const index = new Uint32Array((N - 1) * (N - 1) * 6);
    for (let iz = 0, k = 0; iz < N - 1; iz++)
      for (let ix = 0; ix < N - 1; ix++) {
        const a = iz * N + ix, b = a + N, c = b + 1, d = a + 1;
        index.set([a, b, d, b, c, d], k); k += 6;
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setIndex(new THREE.BufferAttribute(index, 1));
    geo.computeVertexNormals();

    const material = new THREE.ShaderMaterial({
      uniforms: {
        paper: { value: PAPER }, ink: { value: INK }, light: { value: LIGHT },
        fogNear: { value: FOG.near }, fogFar: { value: FOG.far },
        toReal: { value: 1 / AREA.scale }, sea: { value: AREA.sea }
      },
      vertexShader: /* glsl */`
        varying float vAlt; varying vec3 vNormal; varying float vDepth;
        uniform float toReal, sea;
        void main() {
          vAlt = position.y * toReal + sea;
          vNormal = normal;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vDepth = -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        varying float vAlt; varying vec3 vNormal; varying float vDepth;
        uniform vec3 paper, ink, light; uniform float fogNear, fogFar;
        // Anti-aliased line every 'step' metres of altitude, 'px' pixels wide.
        // Lines fade out where they would crowd together, so steep or far slopes stay calm.
        float contour(float step, float px) {
          float v = (vAlt + 0.5) / step, w = max(fwidth(v), 1e-5); // +0.5: heights are whole metres
          float line = 1.0 - smoothstep(px * 0.5, px * 0.5 + 1.0, abs(fract(v - 0.5) - 0.5) / w);
          return line * (1.0 - smoothstep(0.08, 0.3, w));
        }
        void main() {
          float shade = 0.9 + 0.1 * dot(normalize(vNormal), light);
          float lines = max(contour(100.0, 1.4), max(contour(20.0, 0.8) * 0.6, contour(4.0, 0.7) * 0.22));
          vec3 colour = mix(paper * shade, ink, lines * 0.85);
          gl_FragColor = vec4(mix(colour, paper, smoothstep(fogNear, fogFar, vDepth)), 1.0);
          #include <colorspace_fragment>
        }`
    });
    return new THREE.Mesh(geo, material);
  }

  /* ---------- The Salzach ---------- */

  // Smooth river line, terrain lowered under it, water level falling gently downstream.
  carveRiver() {
    const raw = RIVER.path.map(toWorld);
    const path = [];
    for (let i = 0; i < raw.length - 1; i++) { // Catmull-Rom, a point every ~10 m
      const p0 = raw[Math.max(0, i - 1)], p1 = raw[i], p2 = raw[i + 1], p3 = raw[Math.min(raw.length - 1, i + 2)];
      const steps = Math.ceil(Math.hypot(p2.x - p1.x, p2.z - p1.z) / 10);
      for (let s = 0; s < steps; s++) {
        const t = s / steps, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
        path.push({ x: f(p0.x, p1.x, p2.x, p3.x), z: f(p0.z, p1.z, p2.z, p3.z) });
      }
    }
    path.push(raw[raw.length - 1]);

    const half = real(RIVER.width) / 2, flat = half + CELL, bank = 30;
    let water = Infinity;
    for (const p of path) { // never flows uphill
      water = Math.min(water, this.ground(p.x, p.z));
      p.y = water - 1.2;
    }
    // Lower the terrain under and beside the river: for each piece of river,
    // visit only the grid points near it and remember the closest piece.
    const reach = flat + bank, dist = new Float32Array(N * N).fill(Infinity), level = new Float32Array(N * N);
    const toGrid = v => v / CELL + (N - 1) / 2;
    for (let i = 0; i < path.length - 1; i += 4) {
      const a = path[i], b = path[Math.min(i + 4, path.length - 1)];
      const x0 = Math.max(0, Math.floor(toGrid(Math.min(a.x, b.x) - reach))), x1 = Math.min(N - 1, Math.ceil(toGrid(Math.max(a.x, b.x) + reach)));
      const z0 = Math.max(0, Math.floor(toGrid(Math.min(a.z, b.z) - reach))), z1 = Math.min(N - 1, Math.ceil(toGrid(Math.max(a.z, b.z) + reach)));
      for (let iz = z0; iz <= z1; iz++)
        for (let ix = x0; ix <= x1; ix++) {
          const k = iz * N + ix, d = distToSegment((ix / (N - 1) - 0.5) * SIZE, (iz / (N - 1) - 0.5) * SIZE, a, b);
          if (d < dist[k]) { dist[k] = d; level[k] = a.y; }
        }
    }
    for (let k = 0; k < N * N; k++) {
      if (dist[k] > reach) continue;
      const t = Math.max(0, (dist[k] - flat) / bank), y = level[k] - 0.6;
      this.heights[k] = Math.min(this.heights[k], y + (this.heights[k] - y) * t * t);
    }
    for (let i = 0; i < path.length - 1; i += 8)
      this.keepClear.push({ a: path[i], b: path[Math.min(i + 8, path.length - 1)], r: half + 6 });
    return { path, half };
  }

  riverMeshes() {
    const { path, half } = this.river, s = this.sketch;
    const left = [], right = [], tris = [];
    path.forEach((p, i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
      const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
      const nx = -dz / l, nz = dx / l, y = p.y + 0.6;
      left.push([p.x + nx * half, y, p.z + nz * half]);
      right.push([p.x - nx * half, y, p.z - nz * half]);
    });
    for (let i = 0; i < path.length - 1; i++) tris.push(...left[i], ...right[i], ...left[i + 1], ...right[i], ...right[i + 1], ...left[i + 1]);
    s.line(left); s.line(right);
    // a few strokes on the water that show the current
    const r = random(7);
    for (let i = 0; i < path.length - 12; i += 6) {
      const k = r() * 1.2 - 0.6, at = j => left[j].map((v, n) => v + (right[j][n] - v) * (0.5 + k * 0.5));
      if (r() < 0.5) s.line([at(i), at(i + 4 + Math.floor(r() * 6))]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(tris, 3));
    const water = PAPER.clone().multiplyScalar(0.94);
    return [new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: water, side: THREE.DoubleSide }))];
  }

  /* ---------- Buildings ---------- */

  // A house standing on the slope: walls go down to the lowest corner, roof on top.
  house(x, z, w, d, height, rot = 0, roof = "gable") {
    const c = Math.cos(rot), s = Math.sin(rot);
    let low = Infinity, high = -Infinity;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const g = this.ground(x + (u * w * c + v * d * s) / 2, z + (-u * w * s + v * d * c) / 2);
      low = Math.min(low, g); high = Math.max(high, g);
    }
    const base = low - 0.3, top = high + height;
    this.sketch.add(SHAPES.box, x, base, z, rot, w, top - base, d);
    if (roof === "gable") this.sketch.add(SHAPES.roof, x, top, z, rot, w, Math.min(w, d) * 0.42, d);
    if (roof === "hip") this.sketch.add(SHAPES.pyramid, x, top, z, rot, w, Math.min(w, d) * 0.4, d);
    this.colliders.add(x, z, w / 2, d / 2, rot, base, top);
    return top;
  }

  church(x, z, rot) {
    this.house(x, z, 18, 9, 9, rot);
    const tx = x - Math.cos(rot) * 11, tz = z + Math.sin(rot) * 11;
    const top = this.house(tx, tz, 5, 5, 20, rot, "none");
    this.sketch.add(SHAPES.pyramid, tx, top, tz, rot, 5.2, 11, 5.2);
  }

  town(t) {
    const centre = toWorld(t.at), radius = real(t.radius), gap = real(t.gap);
    const rot = this.rand() * Math.PI; // each town has its own street grid direction
    const c = Math.cos(rot), s = Math.sin(rot);
    if (t.church && this.isClear(centre.x, centre.z, 20)) {
      this.church(centre.x, centre.z, rot);
      this.keepClear.push({ a: centre, b: centre, r: 22 });
    }
    for (let u = -radius; u <= radius; u += gap)
      for (let v = -radius; v <= radius; v += gap) {
        const r = Math.hypot(u, v) / radius;
        if (r > 1 || this.rand() > t.fill * (1 - r * r * 0.6)) continue;
        const ju = (this.rand() - 0.5) * gap * 0.25, jv = (this.rand() - 0.5) * gap * 0.25;
        const x = centre.x + (u + ju) * c + (v + jv) * s, z = centre.z - (u + ju) * s + (v + jv) * c;
        const w = gap * (0.45 + this.rand() * 0.25), d = gap * (0.4 + this.rand() * 0.2);
        if (!this.isClear(x, z, Math.max(w, d) / 2) || this.steepness(x, z) > 0.28) continue;
        const floors = t.floors[0] + Math.floor(this.rand() * (t.floors[1] - t.floors[0] + 1));
        const roof = floors > 5 ? "none" : this.rand() < 0.15 ? "hip" : "gable";
        this.house(x, z, w, d, floors * 1.8, rot + (this.rand() < 0.5 ? 0 : Math.PI / 2), roof);
      }
  }

  /* ---------- Landmarks ---------- */

  landmark(l) {
    const p = toWorld(l.at);
    if (l.type !== "runway" && l.type !== "cableway") this.keepClear.push({ a: p, b: p, r: real(l.clear) });
    const s = this.sketch, g = this.ground(p.x, p.z);

    switch (l.type) {
      case "fortress": { // Hohensalzburg: long walls on the hill, palace block, keep and round towers
        const rot = 0.2, at = (u, v) => [p.x + u * Math.cos(rot) + v * Math.sin(rot), p.z - u * Math.sin(rot) + v * Math.cos(rot)];
        const block = (u, v, w, d, h, roof = "gable") => { const [x, z] = at(u, v); return this.house(x, z, w, d, h, rot, roof); };
        block(0, 0, 120, 44, 7, "none");    // outer walls
        block(-6, -4, 34, 18, 20);          // Hoher Stock, the palace
        block(30, 6, 48, 12, 13);           // east wing
        block(-42, 8, 20, 12, 15);          // west bastion
        block(12, -14, 22, 9, 11);          // St. Georg church
        const top = block(4, 8, 8, 8, 27, "none");
        const [kx, kz] = at(4, 8);
        s.add(SHAPES.pyramid, kx, top, kz, rot, 8.5, 7, 8.5);
        for (const [u, v] of [[-58, -20], [-58, 20], [58, -20], [58, 20], [20, 22]]) {
          const [x, z] = at(u, v), y = this.ground(x, z) - 3;
          s.add(SHAPES.tower, x, y, z, 0, 9, 16, 9);
          s.add(SHAPES.cone, x, y + 16, z, 0, 10, 6, 10);
          this.colliders.add(x, z, 4.5, 4.5, 0, y, y + 16);
        }
        break;
      }
      case "cathedral": { // Dom: nave facing west, two west towers, dome over the crossing
        this.house(p.x + 6, p.z, 56, 18, 17);
        this.house(p.x + 14, p.z, 14, 40, 15);                         // transept
        s.add(SHAPES.tower, p.x + 14, g + 17, p.z, 0, 16, 10, 16);    // drum
        s.add(SHAPES.dome, p.x + 14, g + 27, p.z, 0, 16, 14, 16);
        s.add(SHAPES.tower, p.x + 14, g + 34, p.z, 0, 3, 6, 3);       // lantern
        for (const dz of [-7, 7]) {
          const top = this.house(p.x - 24, p.z + dz, 8, 8, 34, 0, "none");
          s.add(SHAPES.dome, p.x - 24, top, p.z + dz, 0, 8, 6, 8);
          s.add(SHAPES.cone, p.x - 24, top + 3, p.z + dz, 0, 2.4, 9, 2.4);
        }
        break;
      }
      case "palace": {
        const [w, d, h] = l.size.map(real);
        this.house(p.x, p.z, w, d, h, 0, "hip");
        if (l.pond) { // Leopoldskroner Weiher, south of the palace
          const ring = [], cx = p.x, cz = p.z + real(260);
          for (let a = 0; a <= 40; a++) {
            const t = (a / 40) * Math.PI * 2;
            ring.push([cx + Math.cos(t) * real(230), this.ground(cx, cz) + 0.3, cz + Math.sin(t) * real(150)]);
          }
          s.line(ring);
        }
        break;
      }
      case "basilica": { // Maria Plain on its hill: nave with two onion-domed towers
        this.house(p.x + 8, p.z, 30, 14, 14);
        for (const dz of [-5, 5]) {
          const top = this.house(p.x - 10, p.z + dz, 6, 6, 28, 0, "none");
          s.add(SHAPES.dome, p.x - 10, top, p.z + dz, 0, 6.5, 6, 6.5);
          s.add(SHAPES.cone, p.x - 10, top + 3, p.z + dz, 0, 1.6, 6, 1.6);
        }
        break;
      }
      case "mast": { // transmitter on the Gaisberg: tapering lattice, seen from all over town
        const h = 60, legs = (y) => { const r = 4 * (1 - y / h) + 0.6; return [[-r, -r], [r, -r], [r, r], [-r, r]]; };
        for (let y = 0; y < h; y += 5) {
          const a = legs(y), b = legs(y + 5);
          for (let i = 0; i < 4; i++) {
            const j = (i + 1) % 4;
            s.line([[p.x + a[i][0], g + y, p.z + a[i][1]], [p.x + b[i][0], g + y + 5, p.z + b[i][1]]]);
            s.line([[p.x + a[i][0], g + y, p.z + a[i][1]], [p.x + b[j][0], g + y + 5, p.z + b[j][1]]]);
            s.line([[p.x + b[i][0], g + y + 5, p.z + b[i][1]], [p.x + b[j][0], g + y + 5, p.z + b[j][1]]]);
          }
        }
        s.line([[p.x, g + h, p.z], [p.x, g + h + 18, p.z]]);
        this.colliders.add(p.x, p.z, 4.6, 4.6, 0, g, g + h);
        break;
      }
      case "cableway": { // Untersbergbahn: two stations and two sagging ropes with a cabin each
        const q = toWorld(l.to);
        const rot = Math.atan2(q.z - p.z, q.x - p.x);
        const ya = this.house(p.x, p.z, 16, 12, 8, -rot), yb = this.house(q.x, q.z, 14, 12, 8, -rot);
        this.keepClear.push({ a: p, b: p, r: 20 });
        const nx = -Math.sin(rot) * 2.5, nz = Math.cos(rot) * 2.5;
        for (const side of [-1, 1]) {
          const rope = [];
          for (let i = 0; i <= 40; i++) {
            const t = i / 40, sag = Math.sin(t * Math.PI) * 60;
            rope.push([p.x + (q.x - p.x) * t + nx * side, ya + (yb - ya) * t - sag + 1, p.z + (q.z - p.z) * t + nz * side]);
          }
          s.line(rope);
          const cab = rope[side > 0 ? 14 : 27];
          s.line([cab, [cab[0], cab[1] - 4, cab[2]]]);
          s.add(SHAPES.box, cab[0], cab[1] - 7, cab[2], -rot, 3, 3, 2.2);
        }
        break;
      }
      case "runway": { // Salzburg airport: painted outline and centre line, flat on the ground
        const half = real(l.length) / 2, a = (l.heading * Math.PI) / 180;
        const dx = Math.sin(a), dz = -Math.cos(a), w = 15;
        const at = (u, v) => [p.x + dx * u - dz * v, this.ground(p.x + dx * u - dz * v, p.z + dz * u + dx * v) + 0.15, p.z + dz * u + dx * v];
        s.line([at(-half, -w), at(half, -w)]);
        s.line([at(-half, w), at(half, w)]);
        s.line([at(-half, -w), at(-half, w)]);
        s.line([at(half, -w), at(half, w)]);
        for (let u = -half + 20; u < half - 20; u += 30) s.line([at(u, 0), at(u + 15, 0)]);
        this.keepClear.push({ a: { x: p.x - dx * half, z: p.z - dz * half }, b: { x: p.x + dx * half, z: p.z + dz * half }, r: 60 });
        break;
      }
    }
  }

  /* ---------- Forest on the slopes ---------- */

  forest() {
    const r = random(42), step = 32;
    for (let x = -SIZE / 2 + step; x < SIZE / 2; x += step)
      for (let z = -SIZE / 2 + step; z < SIZE / 2; z += step) {
        const px = x + (r() - 0.5) * step, pz = z + (r() - 0.5) * step;
        const alt = this.ground(px, pz) / AREA.scale + AREA.sea, steep = this.steepness(px, pz);
        // patchy woods: mostly on slopes between 470 m and the tree line at ~1650 m
        const patch = Math.sin(px * 0.011) * Math.cos(pz * 0.013) + Math.sin((px + pz) * 0.004);
        const chance = alt < 470 ? 0.03 : alt > 1650 ? 0 : 0.18 + steep * 0.9 + patch * 0.2;
        if (r() > chance || steep > 1.1 || !this.isClear(px, pz, 4)) continue;
        const h = 7 + r() * 6, y = this.ground(px, pz) - 0.5;
        this.sketch.add(SHAPES.tree, px, y, pz, r() * 6, h * 0.42, h, h * 0.42);
        this.colliders.add(px, pz, 0.6, 0.6, 0, y, y + h * 0.6);
      }
  }
}
