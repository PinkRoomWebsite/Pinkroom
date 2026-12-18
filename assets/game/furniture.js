/*
  A few placeholder pieces so the studio feels lived in: desks, a kitchen counter, a sofa,
  shelves, equipment cases and light stands. Not the real layout yet: move, add or remove freely.

  Each piece is a list of boxes in its own little space (x across, z in depth, y up, origin at a corner),
  placed at [x, z] in the room and turned by quarter turns. The plane bumps into its outer bounds.
*/
import { PAPER, PINK } from "./sketch.js";

const SOFT_PINK = PAPER.clone().lerp(PINK, 0.45);

// The room's furniture: [piece, x, z, quarter turns].
const LAYOUT = [
  ["counter", 0, 0, 0],
  ["rug", 5.0, 5.8, 0],
  ["desk", 5.2, 6.6, 0], ["desk", 6.85, 6.6, 0], ["desk", 6.8, 8.2, 2], ["desk", 8.45, 8.2, 2], // back to back
  ["desk", 12.4, 8.1, 3], ["desk", 12.4, 9.8, 3],                                                // along the east wall
  ["sofa", 0.85, 5.6, 1], ["table", 1.15, 6.4, 0],
  ["shelf", 2.0, 15.5, 0], ["shelf", 4.2, 15.5, 0],
  ["cases", 8.2, 15.0, 0],
  ["light", 10.0, 12.0, 0], ["light", 12.0, 11.0, 1]
];

/* ---------- The pieces, in their own space: [min, max, colour?] ---------- */

const PIECES = {
  // 1.6 × 0.8 m desk with a monitor at the back and a chair in front (chair side = low z)
  desk: () => [
    [[0, 0.72, 0], [1.6, 0.75, 0.8]],
    ...legs(1.6, 0.8, 0.72),
    [[0.55, 0.75, 0.62], [0.65, 0.95, 0.68]], [[0.3, 0.95, 0.64], [0.9, 1.28, 0.67]], // monitor
    [[0.6, 0, -0.55], [1.05, 0.45, -0.1], SOFT_PINK], [[0.6, 0.45, -0.6], [1.05, 0.95, -0.52]] // chair
  ],
  // white kitchen counter with a sink, like the one in the video
  counter: () => [[[0, 0, 0], [1.95, 0.9, 0.65]], [[0.6, 0.9, 0.12], [1.1, 0.91, 0.5]]],
  sofa: () => [
    [[0, 0, 0], [2.0, 0.42, 0.85]], [[0, 0.42, 0.65], [2.0, 0.82, 0.85]],
    [[0, 0.42, 0], [0.15, 0.62, 0.65]], [[1.85, 0.42, 0], [2.0, 0.62, 0.65]],
    [[0.3, 0.42, 0.45], [0.75, 0.82, 0.62], PINK], [[1.25, 0.42, 0.45], [1.7, 0.82, 0.62], SOFT_PINK] // cushions
  ],
  table: () => [[[0, 0.38, 0], [0.9, 0.42, 0.6]], ...legs(0.9, 0.6, 0.38)],
  rug: () => [[[0, 0, 0], [3.7, 0.008, 3.2], SOFT_PINK]],
  shelf: () => [
    [[0, 0, 0], [0.04, 2.1, 0.45]], [[1.96, 0, 0], [2.0, 2.1, 0.45]],
    ...[0.1, 0.6, 1.1, 1.6, 2.06].map(y => [[0, y, 0], [2.0, y + 0.04, 0.45]]),
    [[0.2, 0.14, 0.05], [0.8, 0.5, 0.4]], [[1.1, 0.64, 0.05], [1.8, 0.9, 0.4], PINK], [[0.3, 1.14, 0.08], [0.7, 1.4, 0.4]]
  ],
  // stacked pink flight cases
  cases: () => [
    [[0, 0, 0], [0.7, 0.4, 0.45], PINK], [[0.8, 0, 0], [1.5, 0.4, 0.45], PINK], [[0.1, 0.4, 0.02], [0.65, 0.72, 0.42], SOFT_PINK]
  ],
  // light stand with a softbox
  light: () => [[[0.2, 0, 0.2], [0.24, 1.9, 0.24]], [[-0.05, 0, -0.05], [0.49, 0.05, 0.49]], [[0, 1.75, 0.15], [0.44, 2.15, 0.35], SOFT_PINK]]
};

function legs(w, d, h, t = 0.04) {
  return [[0, 0], [w - t, 0], [0, d - t], [w - t, d - t]].map(([x, z]) => [[x, 0, z], [x + t, h, z + t]]);
}

/* ---------- Placing them ---------- */

// Turn a point of the piece by quarter turns and move it to (x, z).
function place([px, py, pz], x, z, turns) {
  const [a, b] = [[px, pz], [-pz, px], [-px, -pz], [pz, -px]][turns % 4];
  return [x + a, py, z + b];
}

export const FURNITURE = LAYOUT.map(([name, x, z, turns]) => {
  const boxes = PIECES[name]().map(([min, max, color]) => {
    const a = place(min, x, z, turns), b = place(max, x, z, turns);
    return { min: a.map((v, i) => Math.min(v, b[i])), max: a.map((v, i) => Math.max(v, b[i])), color };
  });
  const bounds = {
    min: [0, 1, 2].map(i => Math.min(...boxes.map(bx => bx.min[i]))),
    max: [0, 1, 2].map(i => Math.max(...boxes.map(bx => bx.max[i])))
  };
  return { name, boxes, bounds, solid: name !== "rug" };
});

export function drawFurniture(sketch) {
  for (const { boxes } of FURNITURE) for (const { min, max, color } of boxes) sketch.box(min, max, { color });
}
