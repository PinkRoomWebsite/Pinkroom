/*
  The bathroom from Pascal's video (18 Dec 2026): a small tiled WC with a wooden door, a low wooden cabinet
  with mesh doors, a toilet under a niche full of bottles, a bamboo rack with toilet paper, a white cube shelf,
  a bin, dark bath mats, a white washer with a plant on top and salmon pink walls above the tiles.
  Measures are estimated from the video (no plan): about 2.1 × 1.7 m, 2.45 m high.

  Units: metres. x runs along the door wall (the door is at z = 0), z into the room towards the toilet, y up.
  The plane here is fingernail sized (about 1.5 cm). Every box in SOLID is a crash.

  Same interface as studio.js, so flight.js can play either room: NAME, CAN_COUNT, PLANE_SCALE, FOG,
  pickCans(), isFree(), ceilingAt(), buildRoom().
*/
import * as THREE from "./vendor/three.min.js";
import { Sketch, PAPER, INK, PINK, NAVY, GOLD, clamp } from "./sketch.js";
import { pickSpots } from "./cans.js";

export const NAME = "Pink Room Bathroom";
export const CAN_COUNT = 5;
export const PLANE_SCALE = 0.3; // 0.3 × the 5 cm studio plane: about 1.5 cm
export const FOG = [2.5, 7];

const W = 2.1, D = 1.7, H = 2.45, TILES = 1.3; // tiles up to 1.3 m, salmon pink paint above
const WOOD = new THREE.Color(0xc98a4b), DARK = PAPER.clone().lerp(INK, 0.75), SALMON = new THREE.Color(0xeab3a0);
const TILE = PAPER.clone().lerp(INK, 0.04), BAMBOO = new THREE.Color(0xd9b77c);

/* ---------- Furniture: [min, max, colour]; all solid ---------- */
const SOLID = [
  // low wooden cabinet with two mesh doors, along the west wall
  [[0, 0, 0.15], [0.42, 0.85, 1.15], WOOD],
  // bamboo rack with toilet paper next to it
  [[0.06, 0, 1.22], [0.36, 0.92, 1.5], BAMBOO],
  // toilet: foot, bowl, open seat, tank, and the brush holder
  [[0.92, 0, 1.2], [1.18, 0.3, 1.62]], [[0.86, 0.3, 1.02], [1.24, 0.42, 1.55]],
  [[0.86, 0.42, 1.5], [1.24, 0.82, 1.56]], [[0.84, 0.42, 1.55], [1.26, 0.86, 1.7]],
  [[1.34, 0, 1.52], [1.44, 0.4, 1.62], DARK],
  // the niche above the toilet: two shelves, bottles on them
  [[0.6, 1.25, 1.5], [1.6, 1.28, 1.7]], [[0.6, 1.62, 1.5], [1.6, 1.65, 1.7]],
  // white cube shelf on the east wall, the bin in front of it
  [[1.72, 0, 0.85], [2.1, 0.78, 1.45]], [[1.52, 0, 1.46], [1.74, 0.36, 1.68], DARK],
  // white washer in the north-east corner, a plant and a pack of paper on top
  [[1.5, 0, 0], [2.1, 0.88, 0.6]], [[1.62, 0.88, 0.1], [1.78, 1.0, 0.26], PINK], [[1.64, 1.0, 0.12], [1.76, 1.32, 0.24], PAPER.clone().lerp(INK, 0.22)],
  [[1.86, 0.88, 0.2], [2.06, 1.12, 0.42]],
  // ceiling lamp
  [[0.9, 2.38, 0.7], [1.2, 2.45, 1.0]]
].map(([min, max, color = PAPER]) => ({ min, max, color }));

const BOTTLES = [ // [x, shelf y, height, colour] standing in the niche
  [0.68, 1.28, 0.2, PINK], [0.78, 1.28, 0.14, NAVY], [0.9, 1.28, 0.24, PAPER], [1.38, 1.28, 0.18, GOLD], [1.5, 1.28, 0.12, PINK],
  [0.7, 1.65, 0.16, PAPER], [0.84, 1.65, 0.22, SALMON], [1.36, 1.65, 0.15, NAVY], [1.48, 1.65, 0.2, PAPER]
];
SOLID.push(...BOTTLES.map(([x, y, h, color]) => ({ min: [x - 0.03, y, 1.56], max: [x + 0.03, y + h, 1.64], color, round: true })));

/* ---------- Where the cans can float, and where the plane may be ---------- */

// Open air spots [x, y, z]; the first one is always used, right in front of the plane.
const CAN_SPOTS = [
  [1.1, 1.45, 1.05], [1.05, 1.0, 0.55], [0.3, 1.35, 0.6], [1.85, 1.6, 0.3], [1.9, 1.1, 1.15], [1.05, 0.72, 0.85],
  [0.55, 2.0, 1.0], [1.6, 2.05, 0.9], [0.22, 1.25, 1.36], [1.4, 0.32, 0.55], [0.7, 0.35, 0.45], [1.55, 0.6, 1.25]
];
export const pickCans = (n = CAN_COUNT) => pickSpots(CAN_SPOTS, n, 0.6);

export function isFree(p, r) {
  if (p.x < r || p.x > W - r || p.y < r || p.y > H - r || p.z < r || p.z > D - r) return false;
  return !SOLID.some(({ min, max }) =>
    p.x > min[0] - r && p.x < max[0] + r && p.y > min[1] - r && p.y < max[1] + r && p.z > min[2] - r && p.z < max[2] + r);
}

export const ceilingAt = () => H;

/* ---------- Drawing ---------- */

const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 14).translate(0, 0.5, 0);

export function buildRoom() {
  const s = new Sketch(), t = 0.1, e = 0.002;

  // floor, ceiling, walls: tiles below, salmon above
  s.box([-t, -t, -t], [W + t, 0, D + t], { outline: false });
  s.box([-t, H, -t], [W + t, H + t, D + t], { outline: false });
  for (const [min, max] of [[[-t, 0, -t], [W + t, H, 0]], [[-t, 0, D], [W + t, H, D + t]], [[-t, 0, 0], [0, H, D]], [[W, 0, 0], [W + t, H, D]]]) {
    s.box(min, [max[0], TILES, max[2]], { color: TILE, outline: false });
    s.box([min[0], TILES, min[2]], max, { color: SALMON, outline: false });
  }
  const tiles = new Sketch();
  tileLines(tiles, e);

  // the wooden door (closed) and its frame, on the north wall
  s.box([0.5, 0, -0.02], [1.3, 2.02, e], { color: WOOD });
  s.line([0.6, 0.15, e], [1.2, 0.15, e], [1.2, 1.9, e], [0.6, 1.9, e], [0.6, 0.15, e]);
  s.box([1.12, 1.0, e], [1.22, 1.03, 0.05], { color: PAPER.clone().lerp(INK, 0.3) });

  for (const b of SOLID) {
    if (b.round) s.add(CYL, (b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2, { sx: 0.05, sz: 0.05, sy: b.max[1] - b.min[1], color: b.color });
    else s.box(b.min, b.max, { color: b.color });
  }
  details(s, e);

  const group = new THREE.Group();
  group.add(s.build(), tiles.build(PAPER.clone().lerp(INK, 0.18)));
  return {
    group,
    start: { pos: new THREE.Vector3(1.1, 1.65 + 0.006, 1.58), yaw: 0 }, // on the upper niche shelf, nose to the door
    intro: new BathroomIntro()
  };
}

// Tile joints on the floor and on the lower walls.
function tileLines(s, e) {
  const step = 0.3;
  for (let x = step; x < W; x += step) s.line([x, e, 0], [x, e, D]);
  for (let z = step; z < D; z += step) s.line([0, e, z], [W, e, z]);
  for (let y = 0.2; y <= TILES; y += 0.2) {
    s.line([e, y, e], [W - e, y, e], [W - e, y, D - e], [e, y, D - e], [e, y, e]);
  }
}

// Things that are only drawn: mesh doors, a toilet roll, the mats, the vent, the water in the bowl.
function details(s, e) {
  s.line([0.42 + e, 0.1, 0.2], [0.42 + e, 0.8, 0.2], [0.42 + e, 0.8, 0.64], [0.42 + e, 0.1, 0.64], [0.42 + e, 0.1, 0.2]);
  s.line([0.42 + e, 0.1, 0.66], [0.42 + e, 0.8, 0.66], [0.42 + e, 0.8, 1.1], [0.42 + e, 0.1, 1.1], [0.42 + e, 0.1, 0.66]);
  for (let k = 0.25; k < 0.64; k += 0.06) s.line([0.42 + e, 0.12, k], [0.42 + e, 0.78, k]); // mesh
  s.add(CYL, 0.21, 0.92, 1.36, { sx: 0.11, sz: 0.11, sy: 0.1 }); // a toilet roll on the rack
  s.box([0.75, 0, 0.62], [1.35, 0.012, 1.0], { color: DARK, outline: false });  // mat in front of the toilet
  s.box([0.55, 0, 0.12], [1.25, 0.012, 0.5], { color: DARK, outline: false });  // mat at the door
  s.line([0.32, 1.52, D - e], [0.48, 1.52, D - e], [0.48, 1.68, D - e], [0.32, 1.68, D - e], [0.32, 1.52, D - e]); // vent
  for (let y = 1.55; y < 1.68; y += 0.03) s.line([0.34, y, D - e], [0.46, y, D - e]);
  s.box([0.95, 0.42, 1.1], [1.15, 0.425, 1.45], { color: PAPER.clone().lerp(NAVY, 0.15), outline: false }); // water
}

/* ---------- Intro: a slow look round the bathroom, the task, then behind the plane ---------- */

const SCRIPT = { look: [0, 5.2], caption: [0.8, 4.6], task: [4.6, 8.4], fly: [5.0, 7.6], end: 7.6 };
const ease = x => x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
const phase = (t, [a, b]) => ease(clamp((t - a) / (b - a), 0, 1));

class BathroomIntro {
  constructor() {
    this.group = new THREE.Group();
    this.orbit = new THREE.Vector3();
    this.look = new THREE.Vector3();
  }

  get end() { return SCRIPT.end; }

  text(t) {
    return {
      caption: t > SCRIPT.caption[0] && t < SCRIPT.caption[1] ? "Someone hid the El Tony cans in the bathroom." : "",
      task: t > SCRIPT.task[0] && t < SCRIPT.task[1]
    };
  }

  update(t, camera, plane) {
    // from the door, a slow pan along the room, then glide over behind the plane in the niche
    const p = phase(t, SCRIPT.look);
    this.orbit.set(0.35 + p * 1.4, 1.55, 0.12);
    const k = phase(t, SCRIPT.fly);
    camera.position.copy(this.orbit).lerp(plane.chasePoint(), k);
    this.look.set(0.5 + p * 1.1, 0.75, D - 0.25).lerp(plane.pos, k);
    camera.lookAt(this.look);
    const fov = 70 - 4 * k;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }
}
