/*
  The opening: seen from the lower shelf of the fridge, next to the paper plane. The five of us walk in from the sides,
  open the door, look in: the El Tony cans are empty. Some reactions, we walk off, the door stays open,
  the task appears and the camera settles behind the plane, ready to fly out.

  Everything is a pure function of time t, so skipping is just jumping to the end.
  Timings in seconds are in SCRIPT.
*/
import * as THREE from "./vendor/three.min.js";
import { solid, clamp, PAPER, INK, PINK } from "./sketch.js";

export const SCRIPT = {
  walkIn: [0.5, 3.6], turn: [3.4, 4.1], open: [4.1, 5.0], lean: [4.8, 5.7],
  empty: [6.0, 9.4], react: [6.3, 8.6], straighten: [6.4, 7.2], turnAway: [8.8, 9.3], walkOut: [9.1, 11.0],
  task: [10.8, 14.2], fly: [11.2, 13.8], end: 13.8
};

/*
  The crew, after the photos on our old website: hair, beard, headwear. All in white PINK ROOM shirts.
  Height, where we come from, stand and leave to (x, z on the floor), how far we crouch to look in, how we react.
*/
const HAIR = { blond: 0xd8b878, dark: 0x3b2f2a }, BEARD = 0x5a4636;
const CREW = [
  { h: 1.82, hair: "long", hairColor: HAIR.blond, face: "mustache", from: [8.85, 1.9], spot: [3.62, 1.8], to: [9.35, 2.4], delay: 0, crouch: 0.45, react: "armsUp" },
  { h: 1.86, hat: "beanie", face: "beard", from: [1.4, 1.1], spot: [2.85, 1.95], to: [1.4, 1.0], delay: 0.35, crouch: 0.6, react: "shrug" },
  { h: 1.78, hair: "medium", hairColor: HAIR.dark, face: "beard", from: [9.35, 2.8], spot: [4.45, 2.0], to: [9.85, 3.1], delay: 0.15, crouch: 0.5, react: "scratch" },
  { h: 1.8, hat: "cap", from: [1.3, 1.6], spot: [2.6, 2.6], to: [1.3, 1.4], delay: 0.7, crouch: 0.8, react: "openArms" },
  { h: 1.84, hair: "short", hairColor: HAIR.dark, face: "mustache", from: [9.85, 3.6], spot: [4.9, 2.6], to: [10.35, 4.0], delay: 0.5, crouch: 0.4, react: "hips" }
];

// Arm poses for the reactions: [upper arm forward, upper arm out, elbow] for left and right.
const REACT = {
  armsUp: [[2.7, -0.25, 0.3], [2.7, 0.25, 0.3]],
  shrug: [[0.3, -0.5, 1.5], [0.3, 0.5, 1.5]],
  scratch: [[0.2, -0.1, 0.3], [2.3, 0.45, 2.0]],
  openArms: [[0.5, -1.1, 0.4], [0.5, 1.1, 0.4]],
  hips: [[-0.3, -0.6, 1.7], [-0.3, 0.6, 1.7]]
};

const FACE_FRIDGE = 0; // facing -z, towards the fridge
const STRIDE = 0.72;   // metres per step

const ease = x => x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
const phase = (t, [a, b]) => ease(clamp((t - a) / (b - a), 0, 1));
const lerp = (a, b, k) => a + (b - a) * k;
const lerpAngle = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const bell = (t, [a, b]) => Math.sin(Math.PI * clamp((t - a) / (b - a), 0, 1)); // 0 → 1 → 0

export class Intro {
  constructor(door, eye) {
    this.door = door;
    this.eye = eye;
    this.people = CREW.map(c => ({ ...c, body: person(c) }));
    this.group = new THREE.Group();
    this.people.forEach(p => this.group.add(p.body.root));
    this.look = new THREE.Vector3();
    this.from = new THREE.Vector3(); // where the camera looks while still in the fridge
  }

  get end() { return SCRIPT.end; }

  // What text to show at time t.
  text(t) {
    return {
      caption: t > SCRIPT.empty[0] && t < SCRIPT.empty[1] ? "The El Tony cans are empty." : "",
      task: t > SCRIPT.task[0] && t < SCRIPT.task[1]
    };
  }

  // Pose everyone and the camera for time t. plane gives the end point of the camera move.
  update(t, camera, plane) {
    this.door.rotation.y = -1.9 * phase(t, SCRIPT.open);
    this.group.visible = t < SCRIPT.walkOut[1];
    this.people.forEach((p, i) => this.pose(p, i, t));

    // camera: deep in the fridge looking out, then out of the door and round behind the plane
    const k = phase(t, SCRIPT.fly);
    this.from.set(this.eye.x, this.eye.y + 0.5, this.eye.z + 1); // looking up at us
    camera.position.copy(this.eye).lerp(plane.chasePoint(), k);
    camera.position.y += Math.sin(k * Math.PI) * 0.02; // a tiny lift, it stays inside the fridge
    this.look.copy(this.from).lerp(plane.pos, k);
    camera.lookAt(this.look);
    const fov = 62 + 4 * k;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }

  pose(p, i, t) {
    const b = p.body, legLen = p.h * 0.47;
    const tin = phase(t - p.delay, SCRIPT.walkIn), tout = phase(t - p.delay * 0.4, SCRIPT.walkOut);
    const pathIn = Math.hypot(p.spot[0] - p.from[0], p.spot[1] - p.from[1]);
    const pathOut = Math.hypot(p.to[0] - p.spot[0], p.to[1] - p.spot[1]);
    b.root.position.set(
      lerp(lerp(p.from[0], p.spot[0], tin), p.to[0], tout), 0,
      lerp(lerp(p.from[1], p.spot[1], tin), p.to[1], tout));

    // facing: where we walk, then the fridge, then where we leave to
    const inYaw = Math.atan2(p.from[0] - p.spot[0], p.from[1] - p.spot[1]);
    const outYaw = Math.atan2(p.spot[0] - p.to[0], p.spot[1] - p.to[1]);
    const yaw = lerpAngle(inYaw, FACE_FRIDGE, phase(t, SCRIPT.turn));
    b.root.rotation.y = lerpAngle(yaw, outYaw, phase(t, SCRIPT.turnAway));

    // walking: the step follows the distance covered, so feet don't slide
    const walked = tin * pathIn + tout * pathOut;
    const moving = (tin > 0 && tin < 1) || (tout > 0 && tout < 1);
    const step = (walked / STRIDE) * Math.PI;
    const swing = moving ? Math.sin(step) * 0.55 : 0;
    const bob = moving ? Math.abs(Math.cos(step)) * 0.035 : 0;

    // crouch and lean in to look, then straighten
    const look = phase(t, SCRIPT.lean) * (1 - phase(t, SCRIPT.straighten));
    const crouch = look * p.crouch;
    b.thighs[0].rotation.x = swing + crouch;
    b.thighs[1].rotation.x = -swing + crouch;
    b.shins[0].rotation.x = -(moving ? Math.max(0, -Math.sin(step)) * 0.9 : 0) - crouch * 2;
    b.shins[1].rotation.x = -(moving ? Math.max(0, Math.sin(step)) * 0.9 : 0) - crouch * 2;
    b.hips.position.y = legLen * Math.cos(crouch) + bob;
    b.torso.rotation.x = -look * (0.45 + p.crouch * 0.4) - (moving ? 0.08 : 0);
    b.torso.rotation.z = moving ? Math.sin(step) * 0.04 : 0;
    b.torso.rotation.y = moving ? Math.sin(step) * 0.1 : 0;

    // arms: swing while walking, the opener reaches for the door, then everyone reacts
    const react = bell(t - i * 0.12, SCRIPT.react) ** 0.6;
    const reach = i === 0 ? bell(t, [SCRIPT.open[0] - 0.4, SCRIPT.lean[1]]) : 0;
    const pose = REACT[p.react];
    b.arms.forEach((arm, side) => {
      const s = side ? 1 : -1, r = pose[side];
      const walkSwing = (side ? swing : -swing) * 0.9;
      arm.upper.rotation.x = lerp(walkSwing + (side ? 1.3 * reach : 0), r[0], react);
      arm.upper.rotation.z = lerp(s * 0.08, r[1], react);
      arm.fore.rotation.x = lerp(0.25 + (moving ? 0.25 : 0), r[2], react);
    });

    // head: looks in, then at each other, glances around while walking
    b.head.rotation.x = -look * 0.35 + react * (p.react === "armsUp" ? 0.35 : 0);
    b.head.rotation.y = phase(t, SCRIPT.straighten) * (1 - phase(t, SCRIPT.turnAway)) * (i % 2 ? 0.6 : -0.6)
      + (moving ? Math.sin(t * 1.3 + i) * 0.15 : 0);
  }
}

/* A person drawn like the room: paper blocks with ink edges, no faces, a white shirt with a small pink logo. */
const SHIRT = 0xffffff, TROUSERS = PAPER.clone().lerp(INK, 0.6), CAP = PAPER.clone().lerp(INK, 0.85);

function person({ h, hat, hair, hairColor, face }) {
  const root = new THREE.Group(), hips = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group();
  const leg = h * 0.47, body = h * 0.29, r = h * 0.064, w = h * 0.165;
  const part = (geo, x, y, z, parent, color) => { const m = solid(geo, color); m.position.set(x, y, z); parent.add(m); return m; };
  const pivot = (x, y, parent) => { const g = new THREE.Group(); g.position.set(x, y, 0); parent.add(g); return g; };
  const bone = (len, thick, parent, color) => part(new THREE.BoxGeometry(thick, len, thick).translate(0, -len / 2, 0), 0, 0, 0, parent, color);
  const limb = (len, thick, x, y, parent, colors) => {
    const upper = pivot(x, y, parent);
    bone(len / 2, thick, upper, colors[0]);
    const lower = pivot(0, -len / 2, upper);
    bone(len / 2, thick * 0.85, lower, colors[1]);
    return [upper, lower];
  };
  const cap = (scaleY, size = 1.06) => new THREE.SphereGeometry(r * size, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, scaleY, 1);

  root.add(hips);
  const legs = [-1, 1].map(side => limb(leg, w * 0.3, side * w * 0.24, 0, hips, [TROUSERS, TROUSERS]));
  legs.forEach(([, shin]) => part(new THREE.BoxGeometry(w * 0.3, w * 0.12, w * 0.55), 0, -leg / 2 - w * 0.06, -w * 0.12, shin)); // shoes
  hips.add(torso);
  part(new THREE.BoxGeometry(w, body, w * 0.5).translate(0, body / 2, 0), 0, 0, 0, torso, SHIRT);
  part(new THREE.BoxGeometry(w * 0.16, w * 0.12, 0.004), -w * 0.22, body * 0.74, -w * 0.25 - 0.002, torso, PINK); // logo on the chest
  const arms = [-1, 1].map(s => {
    const [upper, fore] = limb(body * 1.1, w * 0.19, s * w * 0.62, body * 0.95, torso, [SHIRT, PAPER]); // short sleeves
    return { upper, fore };
  });
  torso.add(head);
  head.position.y = body + r * 1.25;
  part(new THREE.SphereGeometry(r, 10, 8), 0, 0, 0, head);

  // hair: front of the face is -z
  if (hair) part(cap(hair === "short" ? 0.55 : 0.8), 0, r * 0.12, 0, head, hairColor);
  if (hair === "long") part(new THREE.BoxGeometry(r * 2.05, r * 1.7, r * 0.9), 0, -r * 0.55, r * 0.6, head, hairColor); // down to the neck
  if (hair === "medium") part(new THREE.BoxGeometry(r * 1.95, r * 0.9, r * 0.7), 0, -r * 0.1, r * 0.65, head, hairColor);
  if (face === "beard") part(new THREE.SphereGeometry(r * 1.03, 10, 3, Math.PI * 1.2, Math.PI * 0.6, Math.PI * 0.64, Math.PI * 0.28), 0, 0, 0, head, BEARD);
  if (face === "mustache") part(new THREE.BoxGeometry(r * 0.75, r * 0.14, r * 0.2), 0, -r * 0.32, -r * 0.93, head, hairColor === HAIR.blond ? 0xb08f55 : BEARD);

  if (hat === "cap") {
    part(cap(0.75), 0, r * 0.15, 0, head, CAP);
    part(new THREE.BoxGeometry(r * 1.5, r * 0.08, r * 1.1), 0, r * 0.2, -r * 1.2, head, CAP);
  } else if (hat === "beanie") {
    part(cap(1.35, 1.08), 0, r * 0.1, 0, head, CAP);
    part(new THREE.CylinderGeometry(r * 1.1, r * 1.1, r * 0.35, 10), 0, r * 0.2, 0, head, CAP); // folded brim
  }
  return { root, hips, torso, head, arms, thighs: legs.map(l => l[0]), shins: legs.map(l => l[1]) };
}
