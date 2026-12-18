/*
  The drawing style of the game, shared by the studio, the people and the cans:
  paper-coloured solids, lightly shaded, with ink outlines. Like the rest of the website.
*/
import * as THREE from "./vendor/three.min.js";

export const PAPER = new THREE.Color(0xf6f3ec);
export const INK = new THREE.Color(0x151515);
export const PINK = new THREE.Color(0xe8549a);
export const NAVY = new THREE.Color(0x1f2a5c); // El Tony blue
export const GOLD = new THREE.Color(0xf0b93a); // El Tony yellow

const LIGHT = new THREE.Vector3(-0.4, 0.8, -0.3).normalize();

/* Collects solids and draws them all as one mesh plus one set of lines (two draw calls). */
export class Sketch {
  constructor() {
    this.fill = [];  // triangle positions
    this.shade = []; // vertex colours: paper, a little darker where it faces away from the light
    this.lines = []; // line segment positions
    this.prepared = new WeakMap();
    this.m = new THREE.Matrix4();
    this.nm = new THREE.Matrix3();
    this.v = new THREE.Vector3();
  }

  prepare(geo) {
    let p = this.prepared.get(geo);
    if (!p) {
      const tri = geo.index ? geo.toNonIndexed() : geo;
      tri.computeVertexNormals();
      p = { pos: tri.attributes.position.array, nor: tri.attributes.normal.array, edges: new THREE.EdgesGeometry(geo, 25).attributes.position.array };
      this.prepared.set(geo, p);
    }
    return p;
  }

  // Add a geometry stretched by (sx, sy, sz), turned by rotY and placed at (x, y, z). color: paper unless given.
  add(geo, x, y, z, { rotY = 0, sx = 1, sy = 1, sz = 1, tone = 1, color = PAPER, outline = true } = {}) {
    const p = this.prepare(geo), { m, nm, v } = this;
    m.makeRotationY(rotY).scale(v.set(sx, sy, sz)).setPosition(x, y, z);
    nm.getNormalMatrix(m);
    for (let i = 0; i < p.pos.length; i += 3) {
      v.fromArray(p.pos, i).applyMatrix4(m);
      this.fill.push(v.x, v.y, v.z);
      const k = tone * (0.9 + 0.1 * v.fromArray(p.nor, i).applyMatrix3(nm).normalize().dot(LIGHT));
      this.shade.push(color.r * k, color.g * k, color.b * k);
    }
    if (outline) for (let i = 0; i < p.edges.length; i += 3) {
      v.fromArray(p.edges, i).applyMatrix4(m);
      this.lines.push(v.x, v.y, v.z);
    }
  }

  // Axis-aligned box from its min and max corner.
  box([x0, y0, z0], [x1, y1, z1], options) {
    this.add(BOX, (x0 + x1) / 2, y0, (z0 + z1) / 2, { sx: x1 - x0, sy: y1 - y0, sz: z1 - z0, ...options });
  }

  line(...points) {
    for (let i = 1; i < points.length; i++) this.lines.push(...points[i - 1], ...points[i]);
  }

  build(lineColor = INK) {
    const fill = new THREE.BufferGeometry();
    fill.setAttribute("position", new THREE.Float32BufferAttribute(this.fill, 3));
    fill.setAttribute("color", new THREE.Float32BufferAttribute(this.shade, 3));
    const lines = new THREE.BufferGeometry();
    lines.setAttribute("position", new THREE.Float32BufferAttribute(this.lines, 3));
    const group = new THREE.Group();
    group.add(
      new THREE.Mesh(fill, new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })),
      new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: lineColor }))
    );
    return group;
  }
}

// 1 × 1 × 1 box standing on y = 0.
export const BOX = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);

// A single solid with outline as its own object, for things that move (doors, people, cans).
export function solid(geo, color = PAPER, lineColor = INK) {
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), new THREE.LineBasicMaterial({ color: lineColor })));
  return mesh;
}

export const damp = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
