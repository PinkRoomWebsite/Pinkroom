/*
  Placeholder furniture so the studio feels like a real office: a lounge, a big table under pendant lamps,
  desks by the windows (one with a Twin Towers model), a kitchen counter, plants, art, and in the Lager shelves, cases, lights,
  a camera on a tripod and a pink paper backdrop under the high ceiling.
  Not the real layout yet: move, add or remove freely in LAYOUT.

  Each piece is a list of boxes [min, max, colour, deco] in its own little space (x across, z in depth, y up,
  origin at a corner), placed at [x, z] in the room and turned by quarter turns. Every box is solid (touching one
  ends the flight) except deco boxes: tiny details like keyboard keys, drawn only, inside a solid box.
*/
import * as THREE from "./vendor/three.min.js";
import { PAPER, PINK, INK } from "./sketch.js";

const SOFT_PINK = PAPER.clone().lerp(PINK, 0.45);
const GREEN = new THREE.Color(0xa9c2a0); // muted sage, so plants read as plants
const SCREEN = PAPER.clone().lerp(INK, 0.8);
const BOOKS = [PAPER, PINK, SOFT_PINK, GREEN, PAPER.clone().lerp(INK, 0.45)];

// The room's furniture: [piece, x, z, quarter turns].
const LAYOUT = [
  // kitchen, next to the fridge
  ["counter", 3.95, 0, 0],
  // lounge in the west corner
  ["rug", 0.5, 2.9, 0], ["sofa", 0.85, 3.3, 1], ["sofa", 3.3, 5.3, 3], ["table", 1.6, 3.95, 0],
  ["floorLamp", 0.25, 2.6, 0], ["pendant", 2.05, 4.25, 0], ["plant", 0.2, 6.2, 0], ["art", 0, 7.9, 3],
  // big table under three pendant lamps
  ["bigTable", 5.6, 4.4, 0], ["pendant", 6.35, 4.95, 0], ["pendant", 7.1, 4.95, 0], ["pendant", 7.85, 4.95, 0],
  // desks facing the north windows, and along the east wall
  ["desk", 8.3, 0.9, 2], ["deskTowers", 9.95, 0.9, 2], ["desk", 11.6, 0.9, 2], // the middle one has a Twin Towers model
  ["desk", 12.3, 4.8, 3], ["desk", 12.3, 6.5, 3], ["desk", 12.3, 8.2, 3],
  ["plant", 12.6, 8.6, 0], ["plant", 0.2, 8.8, 0], ["art", 9.2, 9.41, 0],
  // Lager
  ["shelf", 1.2, 14.8, 0], ["shelf", 3.4, 14.8, 0], ["cases", 6.0, 14.75, 0],
  ["light", 8.0, 12.0, 0], ["light", 9.6, 13.6, 1], ["tripod", 9.0, 11.3, 0],
  ["backdrop", 10.9, 13.55, 0], ["art", 0.95, 12.5, 3]
];

/* ---------- The pieces, in their own space: [min, max, colour?] ---------- */

const PIECES = {
  // 1.6 × 0.8 m desk, monitor at the back (high z), chair in front (low z): keyboard, mouse, notebook, mug, plant
  desk: () => [...deskBase(), [[1.15, 0.75, 0.5], [1.23, 0.85, 0.58], PINK], ...pottedPlant(1.3, 0.75, 0.55, 0.14)],
  deskTowers: () => [...deskBase(), ...towers(1.15, 0.35)],
  // 3 × 1.1 m table with three chairs on each side
  bigTable: () => [
    [[0, 0.72, 0], [3.0, 0.76, 1.1]], ...legs(3.0, 1.1, 0.72, 0.06),
    ...laptop(0.45, 0.15), ...laptop(2.15, 0.15), ...pottedPlant(1.42, 0.76, 0.45, 0.18),
    [[0.95, 0.76, 0.6], [1.03, 0.86, 0.68], PINK], [[2.6, 0.76, 0.55], [2.9, 0.77, 0.85]], // a mug, a pile of paper
    ...[0.4, 1.3, 2.2].flatMap(x => [...chair(x, -0.55), ...chair(x, 1.2, true)])
  ],
  // white kitchen counter with a sink, like the one in the video
  // with a coffee machine, a kettle and a herb pot
  counter: () => [
    [[0, 0, 0], [1.95, 0.9, 0.65]], [[0.6, 0.9, 0.12], [1.1, 0.91, 0.5]],
    [[1.3, 0.9, 0.3], [1.6, 1.28, 0.6], SCREEN], [[1.36, 0.95, 0.24], [1.54, 1.0, 0.3]],
    [[0.2, 0.9, 0.35], [0.36, 1.12, 0.51]], ...pottedPlant(1.68, 0.9, 0.38, 0.16)
  ],
  sofa: () => [
    [[0, 0, 0], [2.0, 0.42, 0.85]], [[0, 0.42, 0.65], [2.0, 0.82, 0.85]],
    [[0, 0.42, 0], [0.15, 0.62, 0.65]], [[1.85, 0.42, 0], [2.0, 0.62, 0.65]],
    [[0.3, 0.42, 0.45], [0.75, 0.82, 0.62], PINK], [[1.25, 0.42, 0.45], [1.7, 0.82, 0.62], SOFT_PINK]
  ],
  // coffee table with magazines and a candle
  table: () => [
    [[0, 0.38, 0], [0.9, 0.42, 0.6]], ...legs(0.9, 0.6, 0.38),
    [[0.1, 0.42, 0.1], [0.4, 0.44, 0.32], PINK], [[0.14, 0.44, 0.14], [0.42, 0.455, 0.36]], [[0.62, 0.42, 0.3], [0.7, 0.5, 0.38]]
  ],
  rug: () => [[[0, 0, 0], [3.4, 0.008, 3.0], SOFT_PINK]],
  // a lamp hanging from the ceiling on a cord
  pendant: () => [[[-0.005, 2.35, -0.005], [0.005, 3.46, 0.005]], [[-0.18, 2.15, -0.18], [0.18, 2.35, 0.18], PINK]],
  floorLamp: () => [[[0.1, 0, 0.1], [0.14, 1.6, 0.14]], [[-0.03, 0, -0.03], [0.27, 0.03, 0.27]], [[-0.05, 1.5, -0.05], [0.31, 1.75, 0.31], SOFT_PINK]],
  plant: () => pottedPlant(0, 0, 0, 0.42),
  // a big canvas on the wall, like the paintings in the video
  art: () => [[[0, 1.0, 0], [0.75, 2.1, 0.03], PINK], [[0.75, 1.3, 0], [1.25, 1.9, 0.03], SOFT_PINK]],
  shelf: () => [
    [[0, 0, 0], [0.04, 2.1, 0.45]], [[1.96, 0, 0], [2.0, 2.1, 0.45]],
    ...[0.1, 0.6, 1.1, 1.6, 2.06].map(y => [[0, y, 0], [2.0, y + 0.04, 0.45]]),
    [[0.2, 0.14, 0.05], [0.8, 0.5, 0.4]], [[1.1, 0.64, 0.05], [1.8, 0.9, 0.4], PINK],
    ...books(0.1, 1.14, 1.3), ...books(0.5, 1.64, 1.1), ...books(1.0, 0.14, 0.8), ...pottedPlant(1.55, 1.14, 0.12, 0.2)
  ],
  cases: () => [[[0, 0, 0], [0.7, 0.4, 0.45], PINK], [[0.8, 0, 0], [1.5, 0.4, 0.45], PINK], [[0.1, 0.4, 0.02], [0.65, 0.72, 0.42], SOFT_PINK]],
  light: () => [[[0.2, 0, 0.2], [0.24, 1.9, 0.24]], [[-0.05, 0, -0.05], [0.49, 0.05, 0.49]], [[0, 1.75, 0.15], [0.44, 2.15, 0.35], SOFT_PINK]],
  // cinema camera on a tripod
  tripod: () => [
    [[0.18, 0, 0.18], [0.22, 1.3, 0.22]], [[-0.1, 0, -0.1], [0.5, 0.04, 0.5]],
    [[0.05, 1.3, 0.0], [0.35, 1.52, 0.42]], [[0.12, 1.36, -0.18], [0.28, 1.48, 0.0]]
  ],
  // pink paper backdrop: two stands, a crossbar, the paper falling down and sweeping onto the floor
  backdrop: () => [
    [[-0.05, 0, 0], [0, 3.1, 0.05]], [[2.0, 0, 0], [2.05, 3.1, 0.05]], [[-0.05, 3.0, 0], [2.05, 3.08, 0.08]],
    [[0, 0.3, 0.05], [2.0, 3.0, 0.07], PINK], [[0, 0, -1.3], [2.0, 0.01, 0.07], PINK]
  ]
};

// Desk top, legs, monitor, keyboard with real keys, mouse, notebook and the chair.
function deskBase() {
  return [
    [[0, 0.72, 0], [1.6, 0.75, 0.8]], ...legs(1.6, 0.8, 0.72),
    [[0.5, 0.75, 0.56], [0.7, 0.76, 0.7]], [[0.57, 0.76, 0.62], [0.63, 0.95, 0.66]],
    [[0.3, 0.93, 0.64], [0.9, 1.28, 0.67]], [[0.32, 0.95, 0.636], [0.88, 1.26, 0.64], SCREEN, true],
    ...keyboard(0.38, 0.22), [[0.95, 0.75, 0.28], [0.99, 0.77, 0.35]],
    [[0.06, 0.75, 0.18], [0.28, 0.765, 0.48]],
    ...chair(0.6, -0.6)
  ];
}

// A keyboard at (x, z) on a 0.75 m desk: the case (solid) and 4 rows of 12 keys plus a space bar (drawn only).
function keyboard(x, z) {
  const keys = [];
  for (let row = 0; row < 4; row++) for (let col = 0; col < 12; col++) {
    const kx = x + 0.012 + col * 0.037, kz = z + 0.11 - row * 0.03;
    keys.push([[kx, 0.765, kz], [kx + 0.03, 0.772, kz + 0.024], PAPER, true]);
  }
  keys.push([[x + 0.12, 0.765, z + 0.012], [x + 0.33, 0.772, z + 0.03], PAPER, true]);
  return [[[x, 0.75, z], [x + 0.46, 0.765, z + 0.15], PAPER.clone().lerp(INK, 0.12)], ...keys];
}

// An open laptop at (x, z) on a 0.76 m table, screen at the back.
function laptop(x, z) {
  return [
    [[x, 0.76, z], [x + 0.34, 0.775, z + 0.24]], [[x + 0.03, 0.775, z + 0.05], [x + 0.31, 0.778, z + 0.15], PAPER.clone().lerp(INK, 0.15), true],
    [[x, 0.775, z + 0.24], [x + 0.34, 1.0, z + 0.26]], [[x + 0.02, 0.79, z + 0.237], [x + 0.32, 0.98, z + 0.24], SCREEN, true]
  ];
}

// A small snake plant: pink pot of size w at (x, y, z), upright leaves of different heights.
function pottedPlant(x, y, z, w) {
  const leaf = (fx, fz, h) => [[x + w * fx, y + w * 0.9, z + w * fz], [x + w * (fx + 0.14), y + w * (0.9 + h), z + w * (fz + 0.1)], GREEN];
  return [
    [[x, y, z], [x + w, y + w * 0.9, z + w], SOFT_PINK],
    leaf(0.15, 0.2, 1.6), leaf(0.42, 0.12, 2.3), leaf(0.7, 0.3, 1.4), leaf(0.3, 0.6, 1.9), leaf(0.6, 0.66, 2.6), leaf(0.45, 0.42, 1.2)
  ];
}

// A row of books standing on a shelf at height y, from x for the given length.
function books(x, y, length) {
  const row = [];
  for (let bx = x, i = 0; bx < x + length - 0.05; i++) {
    const w = 0.03 + ((i * 7) % 4) * 0.01, h = 0.2 + ((i * 5) % 3) * 0.04;
    row.push([[bx, y + 0.04, 0.08], [bx + w, y + 0.04 + h, 0.36], BOOKS[i % BOOKS.length]]);
    bx += w + 0.004;
  }
  return row;
}

// Model of the Twin Towers on a small base at (x, z) on a 0.75 m desk; antenna on the north tower.
function towers(x, z) {
  return [
    [[x, 0.75, z], [x + 0.26, 0.765, z + 0.2]],
    [[x + 0.03, 0.765, z + 0.03], [x + 0.1, 1.2, z + 0.1]], [[x + 0.15, 0.765, z + 0.1], [x + 0.22, 1.19, z + 0.17]],
    [[x + 0.06, 1.2, z + 0.06], [x + 0.07, 1.29, z + 0.07]]
  ];
}

function legs(w, d, h, t = 0.04) {
  return [[0, 0], [w - t, 0], [0, d - t], [w - t, d - t]].map(([x, z]) => [[x, 0, z], [x + t, h, z + t]]);
}

// A chair at (x, z) of the piece: pink seat, back away from the table (flipped for the far side).
function chair(x, z, flip = false) {
  const back = flip ? [[x, 0.45, z + 0.37], [x + 0.45, 0.92, z + 0.45]] : [[x, 0.45, z], [x + 0.45, 0.92, z + 0.08]];
  return [[[x, 0, z], [x + 0.45, 0.45, z + 0.45], SOFT_PINK], back];
}

/* ---------- Placing them ---------- */

// Turn a point of the piece by quarter turns and move it to (x, z).
function place([px, py, pz], x, z, turns) {
  const [a, b] = [[px, pz], [-pz, px], [-px, -pz], [pz, -px]][turns % 4];
  return [x + a, py, z + b];
}

// Every box of every piece, in room coordinates.
export const FURNITURE = LAYOUT.flatMap(([name, x, z, turns]) => PIECES[name]().map(([min, max, color, deco]) => {
  const a = place(min, x, z, turns), b = place(max, x, z, turns);
  return { min: a.map((v, i) => Math.min(v, b[i])), max: a.map((v, i) => Math.max(v, b[i])), color, solid: name !== "rug" && !deco };
}));

export function drawFurniture(sketch) {
  for (const { min, max, color } of FURNITURE) sketch.box(min, max, { color });
}
