/*
  Our studio, from the floor plan (Bronx Studios, EG): "1. Büro" (130.54 m²) and "2. Lager" (68.67 m²).
  Heights, pillars, beams, windows and the fridge come from the video tour, so they are close, not exact.

  Units: metres. x runs along the long side (east on the plan), z towards the Lager (south), y up.
  Change the room here; everything else follows.
*/
import * as THREE from "./vendor/three.min.js";
import { Sketch, PAPER, INK, solid } from "./sketch.js";
import { FURNITURE, drawFurniture } from "./furniture.js";

export const PLAN = {
  office: { min: [0, 0, 0], max: [13.2, 3.5, 9.9] },        // 1. Büro: 13.2 × 9.9 m
  store: { min: [1.3, 0, 10.2], max: [13.2, 4.4, 15.97] },  // 2. Lager: 11.9 × 5.77 m, higher ceiling
  wall: 0.3,                                                // wall between the two rooms (z 9.9 to 10.2)
  doors: [{ x: [2.4, 4.8], top: 2.6 }, { x: [6.2, 9.5], top: 3.0 }],
  pillars: [[4.6, 4.9], [8.8, 4.9]],                        // free-standing, 0.4 × 0.4 m
  beam: { depth: 0.45, width: 0.3 },                        // under the office ceiling, resting on the pillars
  fridge: { min: [2.0, 0, 0], max: [2.55, 0.85, 0.58] },    // small glass-door fridge, back to the north wall, door facing the room
  // The ten El Tony cans [x, y, z], in a loop from the fridge round the office, through the Lager and back.
  cans: [
    [4.3, 1.2, 0.9], [7.2, 1.9, 1.6], [11.6, 2.3, 2.2], [11.9, 1.6, 7.0], [8.0, 1.75, 8.9],
    [7.8, 1.6, 10.05], [10.8, 1.1, 14.6], [6.4, 3.4, 13.4], [3.6, 1.6, 10.05], [2.0, 2.4, 5.0]
  ]
};

const FLOOR_LINES = PAPER.clone().lerp(INK, 0.14);

/* ---------- Where the plane may be ---------- */

// Open air: the two rooms and the two doorways. Solid: pillars, beams, fridge, furniture.
const AIR = [boxOf(PLAN.office), boxOf(PLAN.store),
  ...PLAN.doors.map(d => ({ min: [d.x[0], 0, PLAN.office.max[2]], max: [d.x[1], d.top, PLAN.store.min[2]], door: true }))];
const SOLID = [
  ...PLAN.pillars.map(([x, z]) => ({ min: [x - 0.2, 0, z - 0.2], max: [x + 0.2, PLAN.office.max[1], z + 0.2] })),
  ...beams().map(b => ({ min: b[0], max: b[1] })),
  boxOf(PLAN.fridge),
  ...FURNITURE.filter(f => f.solid).map(f => f.bounds)
];

function boxOf(b) { return { min: b.min, max: b.max }; }

// Is a ball of radius r at p fully in open air?
export function isFree(p, r) {
  const inAir = AIR.some(({ min, max, door }) =>
    p.x > min[0] + r && p.x < max[0] - r && p.y > min[1] + r && p.y < max[1] - r &&
    (door ? p.z > min[2] - r - 0.01 && p.z < max[2] + r + 0.01 : p.z > min[2] + r && p.z < max[2] - r));
  return inAir && !SOLID.some(({ min, max }) =>
    p.x > min[0] - r && p.x < max[0] + r && p.y > min[1] - r && p.y < max[1] + r && p.z > min[2] - r && p.z < max[2] + r);
}

// Ceiling height above a point on the floor (the Lager is higher than the office).
export function ceilingAt(z) {
  return z > PLAN.store.min[2] ? PLAN.store.max[1] : PLAN.office.max[1];
}

function beams() {
  const { office, beam, pillars } = PLAN, y0 = office.max[1] - beam.depth, y1 = office.max[1], h = beam.width / 2;
  return [
    ...pillars.map(([x]) => [[x - h, y0, 0], [x + h, y1, office.max[2]]]),               // across the room
    [[0, y0, pillars[0][1] - h], [office.max[0], y1, pillars[0][1] + h]]                  // along the room
  ];
}

/* ---------- Drawing ---------- */

export function buildStudio() {
  const { office, store, wall, doors, pillars, fridge } = PLAN;
  const s = new Sketch(), t = wall, H = office.max[1], HS = store.max[1];
  const [W, , D] = office.max, z0 = D, z1 = store.min[2], [sx0, , ] = store.min, SD = store.max[2];

  // floor, slightly darker than the walls, and the two ceilings
  s.box([-t, -0.2, -t], [W + t, 0, SD + t], { tone: 0.95, outline: false });
  s.box([-t, H, -t], [W + t, H + 0.2, z0], { outline: false });
  s.box([sx0 - t, HS, z0], [W + t, HS + 0.2, SD + t], { outline: false });

  // office walls
  s.box([-t, 0, -t], [W + t, H, 0]);
  s.box([-t, 0, 0], [0, H, z0]);
  s.box([W, 0, 0], [W + t, H, z0]);
  // the wall between office and Lager, with its two doorways (it reaches up to the higher Lager ceiling)
  let x = -t;
  for (const d of doors) {
    s.box([x, 0, z0], [d.x[0], HS, z1]);
    s.box([d.x[0], d.top, z0], [d.x[1], HS, z1]);
    x = d.x[1];
  }
  s.box([x, 0, z0], [W + t, HS, z1]);
  // Lager walls
  s.box([sx0 - t, 0, z1], [sx0, HS, SD]);
  s.box([W, 0, z1], [W + t, HS, SD]);
  s.box([sx0 - t, 0, SD], [W + t, HS, SD + t]);

  // pillars and beams
  for (const [px, pz] of pillars) s.box([px - 0.2, 0, pz - 0.2], [px + 0.2, H, pz + 0.2]);
  for (const [a, b] of beams()) s.box(a, b);

  // fluorescent tubes, as in the video
  for (const lz of [2.4, 7.4]) for (const lx of [2.3, 6.7, 11.1]) s.box([lx - 0.8, H - 0.12, lz - 0.05], [lx + 0.8, H - 0.05, lz + 0.05]);
  for (const lx of [4.2, 9.6]) s.box([lx - 0.8, HS - 0.1, 13 - 0.05], [lx + 0.8, HS - 0.03, 13 + 0.05]);

  // windows: tall ones on the north and east side of the office, a high band in the Lager
  const e = 0.01;
  for (const [a, b] of [[0.5, 1.7], [3.8, 4.8], [5.8, 8.6]]) windowX(s, a, b, 0.6, 3.0, e);
  for (const [a, b] of [[1.0, 3.6], [6.2, 8.8]]) windowZ(s, W - e, a, b, 0.5, 2.9);
  windowZ(s, W - e, 4.2, 5.6, 0, 2.6, true); // glass door
  for (const [a, b] of [[2.5, 6.5], [7.5, 11.8]]) windowX(s, a, b, 3.0, 4.1, SD - e);

  drawFurniture(s);
  const fridgeBox = new Sketch();
  fridgeShell(fridgeBox, fridge);

  // faint floor grid, so you always feel height and speed
  const grid = new Sketch();
  for (let gx = 1; gx < W; gx++) grid.line([gx, e, 0], [gx, e, gx > sx0 ? SD : z0]);
  for (let gz = 1; gz < SD; gz++) grid.line([gz > z1 ? sx0 : 0, e, gz], [W, e, gz]);

  const group = new THREE.Group();
  group.add(s.build(), fridgeBox.build(), grid.build(FLOOR_LINES));
  const door = fridgeDoor(fridge);
  group.add(door);
  return { group, door, fridgeEye: new THREE.Vector3((fridge.min[0] + fridge.max[0]) / 2, 0.46, fridge.min[2] + 0.1) };
}

// A window in a wall facing +z or -z (frame, mullion, glass marks).
function windowX(s, x0, x1, y0, y1, z) {
  s.line([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [x0, y0, z]);
  const mid = (x0 + x1) / 2;
  if (x1 - x0 > 1.5) s.line([mid, y0, z], [mid, y1, z]);
  s.line([x0 + 0.25, y1 - 0.5, z], [x0 + 0.6, y1 - 0.15, z]);
}

// A window (or glass door) in a wall facing +x or -x.
function windowZ(s, x, z0, z1, y0, y1, isDoor) {
  s.line([x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1], [x, y0, z0]);
  if (isDoor) s.line([x, 1.0, z1 - 0.15], [x, 1.2, z1 - 0.15]);
  else s.line([x, y0, (z0 + z1) / 2], [x, y1, (z0 + z1) / 2]);
  s.line([x, y1 - 0.5, z0 + 0.25], [x, y1 - 0.15, z0 + 0.6]);
}

// The fridge is built from thin panels, so it also looks right from inside (the intro starts in there).
// Back at z0 against the wall, door at z1.
function fridgeShell(s, { min, max }) {
  const k = 0.035, [x0, y0, z0] = min, [x1, y1, z1] = max, lerpZ = f => z0 + k + (z1 - z0 - k) * f;
  s.box([x0, y0, z0], [x1, y0 + 0.08, z1]);      // base
  s.box([x0, y1 - k, z0], [x1, y1, z1]);         // top
  s.box([x0, y0, z0], [x1, y1, z0 + k]);         // back
  s.box([x0, y0, z0], [x0 + k, y1, z1]);         // sides
  s.box([x1 - k, y0, z0], [x1, y1, z1]);
  for (const y of [0.3, 0.62]) {                 // wire shelves: a frame and three rods
    s.line([x0 + k, y, z0 + k], [x0 + k, y, z1 - 0.03], [x1 - k, y, z1 - 0.03], [x1 - k, y, z0 + k]);
    for (const z of [0.25, 0.5, 0.75]) s.line([x0 + k, y, lerpZ(z)], [x1 - k, y, lerpZ(z)]);
  }
  // empty El Tony cans, knocked over on the shelves
  const can = new THREE.CylinderGeometry(0.033, 0.033, 0.115, 10).rotateZ(Math.PI / 2).translate(0, 0.033, 0);
  [[x0 + 0.1, 0.3, z0 + 0.3, 1.2], [x1 - 0.12, 0.62, z0 + 0.35, 1.9], [x0 + 0.3, 0.08, z0 + 0.4, 0.1]]
    .forEach(([x, y, z, r]) => s.add(can, x, y, z, { rotY: r }));
}

// Glass door, hinged on the x0 side. Open it by turning door.rotation.y towards -1.9.
function fridgeDoor({ min, max }) {
  const h = max[1] - min[1], w = max[0] - min[0], f = 0.04;
  const door = new THREE.Group();
  door.position.set(min[0], min[1], max[2] + 0.01);
  const bar = (x, y, bw, bh) => {
    const m = solid(new THREE.BoxGeometry(bw, bh, 0.03));
    m.position.set(x + bw / 2, y + bh / 2, 0);
    door.add(m);
  };
  bar(0, 0, w, f); bar(0, h - f, w, f); bar(0, 0, f, h); bar(w - f, 0, f, h);
  // glass: just a few light strokes
  const glass = new Sketch();
  glass.line([f + 0.05, h - 0.25, 0], [f + 0.2, h - 0.1, 0]);
  glass.line([f + 0.05, h - 0.4, 0], [f + 0.32, h - 0.14, 0]);
  door.add(glass.build(PAPER.clone().lerp(INK, 0.35)));
  return door;
}
