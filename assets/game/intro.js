/*
  The opening: seen from deep inside the fridge. The five of us walk in from the sides, open the door,
  look in: the El Tony cans are empty. Some reactions, we walk off, the task appears
  and the camera flies out to the paper plane.

  Everything is a pure function of time t, so skipping is just jumping to the end.
  Timings in seconds are in SCRIPT.
*/
import * as THREE from "./vendor/three.min.js";
import { solid, clamp } from "./sketch.js";

export const SCRIPT = {
  walkIn: [0.5, 3.6], turn: [3.4, 4.1], open: [4.1, 5.0], lean: [4.8, 5.7],
  empty: [6.0, 9.4], react: [6.3, 8.6], straighten: [6.4, 7.2], turnAway: [8.8, 9.3], walkOut: [9.1, 11.0],
  task: [10.8, 14.2], fly: [11.2, 13.8], end: 13.8
};

/*
  The crew: height, headwear, where we come from, stand and leave to (x, z on the floor),
  how far we crouch to look in, and how we react to the empty fridge.
*/
const CREW = [
  { name: "Pascal", h: 1.82, hat: "cap", from: [7.5, 1.9], spot: [2.27, 1.8], to: [8.0, 2.4], delay: 0, crouch: 0.15, react: "armsUp" },
  { name: "Lukas", h: 1.86, hat: "beanie", from: [0.25, 0.9], spot: [1.5, 1.95], to: [0.25, 0.8], delay: 0.35, crouch: 0.55, react: "shrug" },
  { name: "Matthias", h: 1.78, hat: "", from: [8.0, 2.8], spot: [3.1, 2.0], to: [8.5, 3.1], delay: 0.15, crouch: 0.3, react: "scratch" },
  { name: "Max", h: 1.8, hat: "hood", from: [0.2, 1.5], spot: [1.25, 2.6], to: [0.2, 1.3], delay: 0.7, crouch: 0.8, react: "openArms" },
  { name: "Philipp", h: 1.84, hat: "cap", from: [8.5, 3.6], spot: [3.55, 2.6], to: [9.0, 4.0], delay: 0.5, crouch: 0.2, react: "hips" }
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
    this.from.set(this.eye.x, this.eye.y + 0.12, this.eye.z + 1);
    camera.position.copy(this.eye).lerp(plane.chasePoint(), k);
    camera.position.y += Math.sin(k * Math.PI) * 0.5; // a small arc up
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

/* A person drawn like the room: paper blocks with ink edges, no faces. Knees and elbows bend. */
function person({ h, hat }) {
  const root = new THREE.Group(), hips = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group();
  const leg = h * 0.47, body = h * 0.29, r = h * 0.064, w = h * 0.165;
  const part = (geo, x, y, z, parent) => { const m = solid(geo); m.position.set(x, y, z); parent.add(m); return m; };
  const pivot = (x, y, parent) => { const g = new THREE.Group(); g.position.set(x, y, 0); parent.add(g); return g; };
  const bone = (len, thick, parent) => part(new THREE.BoxGeometry(thick, len, thick).translate(0, -len / 2, 0), 0, 0, 0, parent);
  const limb = (len, thick, x, y, parent) => {
    const upper = pivot(x, y, parent);
    bone(len / 2, thick, upper);
    const lower = pivot(0, -len / 2, upper);
    bone(len / 2, thick * 0.85, lower);
    return [upper, lower];
  };

  root.add(hips);
  const legs = [limb(leg, w * 0.3, -w * 0.24, 0, hips), limb(leg, w * 0.3, w * 0.24, 0, hips)];
  legs.forEach(([, shin]) => part(new THREE.BoxGeometry(w * 0.3, w * 0.12, w * 0.55), 0, -leg / 2 - w * 0.06, -w * 0.12, shin)); // shoes
  hips.add(torso);
  part(new THREE.BoxGeometry(w, body, w * 0.5).translate(0, body / 2, 0), 0, 0, 0, torso);
  const arms = [-1, 1].map(s => {
    const [upper, fore] = limb(body * 1.1, w * 0.19, s * w * 0.62, body * 0.95, torso);
    return { upper, fore };
  });
  torso.add(head);
  head.position.y = body + r * 1.25;
  part(new THREE.SphereGeometry(r, 8, 6), 0, 0, 0, head);

  if (hat === "cap") {
    part(new THREE.SphereGeometry(r * 1.05, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0, r * 0.15, 0, head);
    part(new THREE.BoxGeometry(r * 1.5, r * 0.08, r * 1.1), 0, r * 0.2, -r * 1.2, head);
  } else if (hat === "beanie") {
    part(new THREE.SphereGeometry(r * 1.08, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.35, 1), 0, r * 0.1, 0, head);
  } else if (hat === "hood") {
    part(new THREE.SphereGeometry(r * 1.25, 8, 6, Math.PI * 1.7, Math.PI * 1.6), 0, r * 0.1, r * 0.1, head);
  }
  return { root, hips, torso, head, arms, thighs: legs.map(l => l[0]), shins: legs.map(l => l[1]) };
}
