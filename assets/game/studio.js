/*
  Our studio, from the floor plan (Bronx Studios, EG, unit "2. Büro"): "1. Büro" (130.54 m²) and "2. Lager" (68.67 m²),
  checked against the video tour: room height 3.46 m (RH on the plan), office and Lager open to each other along a row
  of free-standing white columns (arched niches in their cladding, one under each ceiling beam, a cable tray along them),
  the Lager's west end all windows with a glass door, fluorescent tubes along the room, and a double-height void
  ("Luftraum" on the plan) at the east end of the Lager.

  Units: metres. x runs along the long side (east on the plan), z towards the Lager (south), y up.
  Change the room here; everything else follows. Furniture is in furniture.js.
  The game's room (with the fridge intro and the crew). bathroom.js is the other room; ROOM in flight.js picks one.
*/
import * as THREE from "./vendor/three.min.js";
import { Sketch, PAPER, INK, NAVY, solid } from "./sketch.js";
import { FURNITURE, drawFurniture } from "./furniture.js";
import { pickSpots } from "./cans.js";
import { Intro } from "./intro.js";

export const NAME = "Pink Room Studio";
export const PLANE_SCALE = 0.3; // 0.3 × the 5 cm plane: about 1.5 cm, fingernail sized
export const FOG = [5, 22];

export const PLAN = {
  office: { min: [0, 0, 0], max: [13.1, 3.46, 9.44] },       // 1. Büro: 13.1 × 9.44 m
  store: { min: [0.95, 0, 9.74], max: [13.1, 3.46, 15.26] },  // 2. Lager: 12.15 × 5.52 m
  void: { min: [10.5, 0, 9.74], max: [13.1, 6.4, 14.0] },    // Luftraum: open up to the roof, with a skylight
  wall: 0.3,                                                  // between office and Lager (z 9.44 to 9.74)
  openings: [[0.95, 13.1]],                                    // open from the Lager's west wall to the east, up to the beam
  beamBottom: 3.05,
  columns: [1.77, 5.37, 8.63, 10.25],                         // west edge of each 0.35 m column, under the beams
  beamsX: [1.92, 5.52, 8.78],                                 // beams running north–south, 0.3 m wide
  fridge: { min: [3.35, 0, 0], max: [3.9, 0.85, 0.58] },      // small glass-door fridge, back to the north wall
  shelfY: [0.3, 0.62],
  // Places in open air where El Tony cans can float [x, y, z]. Each flight picks canCount of them at random;
  // the first can always waits right in front of the fridge, so you see what to look for.
  canCount: 5,
  canSpots: [
    [3.6, 0.9, 2.6], [6.5, 1.3, 6.6], [7.15, 1.4, 9.59], [11.8, 3.2, 11.9], [3.25, 1.4, 9.59], [11.7, 1.5, 9.59],
    [9.8, 1.4, 3.2], [5.0, 1.8, 2.0], [2.4, 1.9, 7.2], [9.5, 2.2, 6.8], [4.5, 1.5, 12.3], [7.5, 2.3, 12.6],
    [11.5, 1.6, 6.0], [6.0, 2.4, 8.0], [2.6, 1.6, 12.0], [10.0, 2.6, 2.0]
  ]
};

const FLOOR_LINES = PAPER.clone().lerp(INK, 0.14);

export const CAN_COUNT = PLAN.canCount;
export const pickCans = (n = CAN_COUNT) => pickSpots(PLAN.canSpots, n, 2.5);

/* ---------- Where the plane may be ---------- */

const { office, store, void: VOID, wall, fridge } = PLAN;
const z0 = office.max[2], z1 = store.min[2];

// Open air: the rooms, the void and the openings between office and Lager.
const AIR = [office, store, VOID,
  ...PLAN.openings.map(([a, b]) => ({ min: [a, 0, z0], max: [b, PLAN.beamBottom, z1], opening: true }))];

// Solid: columns, beams, the fridge's panels and shelves, furniture.
const SOLID = [
  ...PLAN.columns.map(x => ({ min: [x, 0, z0 - 0.03], max: [x + 0.35, office.max[1], z1 + 0.03] })),
  ...beams(),
  { min: [store.min[0], 2.8, 9.12], max: [office.max[0], 2.86, 9.4] }, // cable tray along the columns
  ...fridgePanels(fridge),
  ...FURNITURE.filter(f => f.solid)
];

// Is a ball of radius r at p fully in open air?
export function isFree(p, r) {
  const inAir = AIR.some(({ min, max, opening }) =>
    p.x > min[0] + r && p.x < max[0] - r && p.y > min[1] + r && p.y < max[1] - r &&
    (opening ? p.z > min[2] - r - 0.01 && p.z < max[2] + r + 0.01 : p.z > min[2] + r && p.z < max[2] - r));
  return inAir && !SOLID.some(({ min, max }) =>
    p.x > min[0] - r && p.x < max[0] + r && p.y > min[1] - r && p.y < max[1] + r && p.z > min[2] - r && p.z < max[2] + r);
}

// Ceiling height above a point (the void is much higher).
export function ceilingAt(x, z) {
  const { min, max } = VOID;
  return x > min[0] && z > min[2] && z < max[2] ? max[1] : office.max[1];
}

function beams() {
  const y0 = PLAN.beamBottom, y1 = office.max[1];
  return PLAN.beamsX.map(x => ({ min: [x - 0.15, y0, 0], max: [x + 0.15, y1, store.max[2]] }));
}

// Back at the wall, door at the front. Panels first (drawn), then the two shelves (collision only).
function fridgePanels({ min, max }) {
  const k = 0.035, [x0, y0, zf0] = min, [x1, y1, zf1] = max;
  return [
    { min: [x0, y0, zf0], max: [x1, y0 + 0.08, zf1] }, { min: [x0, y1 - k, zf0], max: [x1, y1, zf1] },
    { min: [x0, y0, zf0], max: [x1, y1, zf0 + k] },
    { min: [x0, y0, zf0], max: [x0 + k, y1, zf1] }, { min: [x1 - k, y0, zf0], max: [x1, y1, zf1] },
    ...PLAN.shelfY.map(y => ({ min: [x0 + k, y - 0.012, zf0 + k], max: [x1 - k, y, zf1 - 0.03] }))
  ];
}

/* ---------- Drawing ---------- */

// The room as flight.js plays it: scene, start spot and the fridge intro.
export function buildRoom() {
  const studio = buildStudio();
  return { group: studio.group, start: studio.start, intro: new Intro(studio.door, studio.fridgeEye) };
}

export function buildStudio() {
  const s = new Sketch(), t = wall, H = office.max[1], W = office.max[0];
  const SX = store.min[0], SD = store.max[2], VX = VOID.min[0], HV = VOID.max[1], VZ = VOID.max[2];

  // floor, slightly darker than the walls, and the ceilings
  s.box([-t, -0.2, -t], [W + t, 0, SD + t], { tone: 0.95, outline: false });
  s.box([-t, H, -t], [W + t, H + 0.2, z0], { outline: false });
  s.box([SX - t, H, z0], [VX, H + 0.2, SD + t], { outline: false });
  s.box([VX, H, VZ], [W + t, H + 0.2, SD + t], { outline: false });
  s.box([VX - t, HV, z0], [W + t, HV + 0.2, VZ + t], { outline: false });

  // office walls
  s.box([-t, 0, -t], [W + t, H, 0]);
  s.box([-t, 0, 0], [0, H, z0]);
  s.box([W, 0, 0], [W + t, H, z0]);
  // the line between office and Lager: wall pieces, the beam over each opening, cladded columns
  let x = -t;
  for (const [a, b] of PLAN.openings) {
    s.box([x, 0, z0], [a, H, z1]);
    s.box([a, PLAN.beamBottom, z0], [b, H, z1]);
    x = b;
  }
  s.box([x, 0, z0], [W + t, H, z1]);
  for (const cx of PLAN.columns) {
    s.box([cx, 0, z0 - 0.03], [cx + 0.35, H, z1 + 0.03]);
    for (const z of [z0 - 0.03 - 0.005, z1 + 0.03 + 0.005]) archNiche(s, cx + 0.07, cx + 0.28, z);
  }
  // cable tray: rails and rungs
  s.box([SX, 2.8, 9.12], [W, 2.86, 9.4], { outline: false, tone: 0.9 });
  for (const z of [9.12, 9.4]) s.line([SX, 2.86, z], [W, 2.86, z]);
  for (let tx = SX + 0.3; tx < W; tx += 0.3) s.line([tx, 2.8, 9.12], [tx, 2.8, 9.4]);
  // Lager walls
  s.box([SX - t, 0, z1], [SX, H, SD]);
  s.box([W, 0, z1], [W + t, HV, VZ]);
  s.box([W, 0, VZ], [W + t, H, SD]);
  s.box([SX - t, 0, SD], [W + t, H, SD + t]);
  // the void: walls above the Lager ceiling
  s.box([VX - t, H, z0], [VX, HV, VZ + t]);
  s.box([VX, H, z0], [W + t, HV, z1]);
  s.box([VX, H, VZ], [W + t, HV, VZ + t]);

  // beams across the ceiling
  for (const { min, max } of beams()) s.box(min, max);

  // fluorescent tubes, as in the video
  for (const lz of [2.5, 7.2]) for (const lx of [3.6, 7.2, 10.8]) s.box([lx - 0.75, H - 0.12, lz - 0.05], [lx + 0.75, H - 0.05, lz + 0.05]);
  for (const lx of [3.6, 7.2]) s.box([lx - 0.75, H - 0.1, 12.6 - 0.05], [lx + 0.75, H - 0.03, 12.6 + 0.05]);

  // windows and doors on the north side, a high window band and a skylight in the void
  const e = 0.01;
  windowX(s, 0.15, 1.0, 0, 2.6, e, true);
  windowX(s, 1.95, 3.15, 0, 2.6, e, true);
  for (const [a, b] of [[4.2, 5.4], [6.4, 7.6], [9.0, 10.2], [11.4, 12.6]]) windowX(s, a, b, 1.12, 2.9, e);
  windowZ(s, W - e, 10.2, 13.6, 3.9, 5.9);
  // the Lager's west end: two tall windows and a glass door between them
  windowZ(s, SX + e, 9.95, 11.6, 0.45, 2.75);
  windowZ(s, SX + e, 11.75, 13.25, 0, 2.75);
  s.line([SX + e, 1.05, 13.1], [SX + e, 1.25, 13.1]);
  windowZ(s, SX + e, 13.4, 15.05, 0.45, 2.75);
  s.line([VX + 0.4, HV - e, 10.4], [W - 0.4, HV - e, 10.4], [W - 0.4, HV - e, 13.4], [VX + 0.4, HV - e, 13.4], [VX + 0.4, HV - e, 10.4]);

  drawFurniture(s);
  const fridgeBox = new Sketch();
  fridgeShell(fridgeBox, fridge);

  // faint floor grid, so you always feel height and speed
  const grid = new Sketch();
  for (let gx = 1; gx < W; gx++) grid.line([gx, e, 0], [gx, e, gx > SX ? SD : z0]);
  for (let gz = 1; gz < SD; gz++) grid.line([gz > z1 ? SX : 0, e, gz], [W, e, gz]);

  const group = new THREE.Group();
  group.add(s.build(), fridgeBox.build(), grid.build(FLOOR_LINES));
  const door = fridgeDoor(fridge);
  group.add(door);
  const cx = (fridge.min[0] + fridge.max[0]) / 2;
  return {
    group, door,
    fridgeEye: new THREE.Vector3(cx, PLAN.shelfY[0] + 0.12, fridge.min[2] + 0.07), // on the lower shelf, behind the plane
    start: { pos: new THREE.Vector3(cx, PLAN.shelfY[0] + 0.012, fridge.max[2] - 0.14), yaw: Math.PI } // lower shelf, nose to the door
  };
}

// A window (or glass door) in a wall facing +z or -z: frame, mullion, glass marks.
function windowX(s, x0, x1, y0, y1, z, isDoor) {
  s.line([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [x0, y0, z]);
  if (isDoor) s.line([x1 - 0.12, 1.0, z], [x1 - 0.12, 1.2, z]);
  else if (x1 - x0 > 1) s.line([(x0 + x1) / 2, y0, z], [(x0 + x1) / 2, y1, z]);
  s.line([x0 + 0.2, y1 - 0.45, z], [x0 + 0.5, y1 - 0.15, z]);
}

// The pointed arch niche in a column's cladding, on the face at z.
function archNiche(s, x0, x1, z) {
  const xm = (x0 + x1) / 2, pts = [[x0, 0.35, z], [x0, 2.25, z]];
  for (let i = 1; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push([x0 + (xm - x0) * Math.sin(a), 2.25 + 0.32 * (1 - Math.cos(a)), z]); }
  for (let i = 5; i >= 0; i--) { const a = (i / 6) * Math.PI / 2; pts.push([x1 - (x1 - xm) * Math.sin(a), 2.25 + 0.32 * (1 - Math.cos(a)), z]); }
  pts.push([x1, 0.35, z], [x0, 0.35, z]);
  s.line(...pts);
}

// A window in a wall facing +x or -x.
function windowZ(s, x, za, zb, y0, y1) {
  s.line([x, y0, za], [x, y1, za], [x, y1, zb], [x, y0, zb], [x, y0, za]);
  for (let z = za + 0.85; z < zb; z += 0.85) s.line([x, y0, z], [x, y1, z]);
}

// The fridge is built from thin panels, so it also looks right from inside (the intro starts in there).
function fridgeShell(s, box) {
  const k = 0.035, [x0, , zf0] = box.min, [x1, , zf1] = box.max, lerpZ = f => zf0 + k + (zf1 - zf0 - k) * f;
  for (const { min, max } of fridgePanels(box).slice(0, 5)) s.box(min, max);
  for (const y of PLAN.shelfY) { // wire shelves: a frame and three rods
    s.line([x0 + k, y, zf0 + k], [x0 + k, y, zf1 - 0.03], [x1 - k, y, zf1 - 0.03], [x1 - k, y, zf0 + k]);
    for (const f of [0.25, 0.5, 0.75]) s.line([x0 + k, y, lerpZ(f)], [x1 - k, y, lerpZ(f)]);
  }
  // empty El Tony cans, knocked over
  const can = new THREE.CylinderGeometry(0.033, 0.033, 0.115, 10).rotateZ(Math.PI / 2).translate(0, 0.033, 0);
  [[x0 + 0.1, PLAN.shelfY[0], zf0 + 0.14, 0.2], [x1 - 0.12, PLAN.shelfY[1], zf0 + 0.12, 0.3], [x1 - 0.1, 0.08, zf0 + 0.35, 1.4]]
    .forEach(([x, y, z, r]) => s.add(can, x, y, z, { rotY: r, color: NAVY }));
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
  const glass = new Sketch(); // glass: just a few light strokes
  glass.line([f + 0.05, h - 0.25, 0], [f + 0.2, h - 0.1, 0]);
  glass.line([f + 0.05, h - 0.4, 0], [f + 0.32, h - 0.14, 0]);
  door.add(glass.build(PAPER.clone().lerp(INK, 0.35)));
  return door;
}
