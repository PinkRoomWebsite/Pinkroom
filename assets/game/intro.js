/*
  The opening: seen from inside the fridge. The five of us walk up, open the door, look in:
  the El Tony cans are empty. We walk off, the task appears and the camera flies out to the paper plane.

  Everything is a pure function of time t, so skipping is just jumping to the end.
  Timings in seconds are in SCRIPT.
*/
import * as THREE from "./vendor/three.min.js";
import { solid, clamp } from "./sketch.js";

export const SCRIPT = {
  walkIn: [0.8, 4.2], turn: [4.2, 4.8], open: [4.8, 5.8], lean: [5.8, 6.8],
  empty: [6.8, 10], straighten: [7.8, 8.8], turnAway: [9.6, 10.2], walkOut: [10.2, 12.8],
  task: [12.2, 15.5], fly: [12.6, 15], end: 15
};

// The crew: height, headwear, where we come from, stand and leave to (x, z on the floor).
const CREW = [
  { name: "Pascal", h: 1.82, hat: "cap", from: [6.5, 6.5], spot: [2.27, 1.6], to: [8.5, 1.5], delay: 0.0 },
  { name: "Lukas", h: 1.86, hat: "beanie", from: [3.5, 8.5], spot: [1.5, 2.0], to: [9.0, 2.6], delay: 0.3 },
  { name: "Matthias", h: 1.78, hat: "", from: [8.5, 4.0], spot: [3.1, 2.05], to: [7.5, 1.0], delay: 0.15 },
  { name: "Max", h: 1.8, hat: "hood", from: [1.2, 8.0], spot: [0.95, 2.65], to: [9.5, 3.4], delay: 0.5 },
  { name: "Philipp", h: 1.84, hat: "cap", from: [10.0, 6.0], spot: [3.7, 2.6], to: [8.0, 4.2], delay: 0.6 }
];

const FACE_FRIDGE = 0; // facing -z, towards the fridge

const ease = x => x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
const phase = (t, [a, b]) => ease(clamp((t - a) / (b - a), 0, 1));
const lerp = (a, b, k) => a + (b - a) * k;
const lerpAngle = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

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

    // camera: inside the fridge looking out, then out of the door and round behind the plane
    const k = phase(t, SCRIPT.fly);
    this.from.set(this.eye.x, this.eye.y + 0.14, this.eye.z + 0.6);
    const end = plane.chasePoint();
    camera.position.copy(this.eye).lerp(end, k);
    camera.position.y += Math.sin(k * Math.PI) * 0.5; // a small arc up
    this.look.copy(this.from).lerp(plane.pos, k);
    camera.lookAt(this.look);
    const fov = 62 + 6 * k;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }

  pose(p, i, t) {
    const { root, hips, legs, arms, head, torso } = p.body;
    const tin = phase(t - p.delay, SCRIPT.walkIn), tout = phase(t - p.delay * 0.5, SCRIPT.walkOut);
    const x = lerp(lerp(p.from[0], p.spot[0], tin), p.to[0], tout);
    const z = lerp(lerp(p.from[1], p.spot[1], tin), p.to[1], tout);

    // facing: where we walk, then the fridge, then where we leave to
    const inYaw = Math.atan2(p.from[0] - p.spot[0], p.from[1] - p.spot[1]);
    const outYaw = Math.atan2(p.spot[0] - p.to[0], p.spot[1] - p.to[1]);
    let yaw = lerpAngle(inYaw, FACE_FRIDGE, phase(t, SCRIPT.turn));
    yaw = lerpAngle(yaw, outYaw, phase(t, SCRIPT.turnAway));
    root.position.set(x, 0, z);
    root.rotation.y = yaw;

    // walking: legs and arms swing with the distance covered
    const moving = (tin > 0 && tin < 1) || (tout > 0 && tout < 1);
    const stride = Math.sin((t - p.delay) * 9 + i) * (moving ? 0.5 : 0);
    legs[0].rotation.x = stride; legs[1].rotation.x = -stride;
    arms[0].rotation.x = -stride * 0.8; arms[1].rotation.x = stride * 0.8;
    hips.position.y = p.h * 0.47 + (moving ? Math.abs(stride) * 0.03 : 0);

    // lean in to look, straighten, look at each other
    const lean = phase(t, SCRIPT.lean) * (1 - phase(t, SCRIPT.straighten));
    torso.rotation.x = -lean * (i === 0 ? 0.75 : 0.45);
    head.rotation.x = -lean * 0.4;
    head.rotation.y = phase(t, SCRIPT.straighten) * (1 - phase(t, SCRIPT.turnAway)) * (i % 2 ? 0.7 : -0.7);
    if (i === 0) arms[1].rotation.x += 1.2 * phase(t, [SCRIPT.open[0] - 0.4, SCRIPT.open[0]]) * (1 - phase(t, SCRIPT.lean)); // opens the door
  }
}

/* A person drawn like the room: simple paper blocks with ink edges, no faces. */
function person({ h, hat }) {
  const root = new THREE.Group(), hips = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group();
  const leg = h * 0.47, body = h * 0.3, r = h * 0.062, w = h * 0.17;
  const part = (geo, x, y, z, parent) => { const m = solid(geo); m.position.set(x, y, z); parent.add(m); return m; };
  const limb = (len, thick, x, y, parent) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    part(new THREE.BoxGeometry(thick, len, thick).translate(0, -len / 2, 0), 0, 0, 0, pivot);
    parent.add(pivot);
    return pivot;
  };

  root.add(hips);
  hips.position.y = leg;
  const legs = [limb(leg, w * 0.3, -w * 0.24, 0, hips), limb(leg, w * 0.3, w * 0.24, 0, hips)];
  hips.add(torso);
  part(new THREE.BoxGeometry(w, body, w * 0.5).translate(0, body / 2, 0), 0, 0, 0, torso);
  const arms = [limb(body * 1.05, w * 0.2, -w * 0.62, body * 0.95, torso), limb(body * 1.05, w * 0.2, w * 0.62, body * 0.95, torso)];
  torso.add(head);
  head.position.y = body + r * 1.15;
  part(new THREE.SphereGeometry(r, 8, 6), 0, 0, 0, head);

  if (hat === "cap") {
    part(new THREE.SphereGeometry(r * 1.05, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0, r * 0.15, 0, head);
    part(new THREE.BoxGeometry(r * 1.5, r * 0.08, r * 1.1), 0, r * 0.2, -r * 1.2, head);
  } else if (hat === "beanie") {
    part(new THREE.SphereGeometry(r * 1.08, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.35, 1), 0, r * 0.1, 0, head);
  } else if (hat === "hood") {
    part(new THREE.SphereGeometry(r * 1.25, 8, 6, Math.PI * 1.7, Math.PI * 1.6), 0, r * 0.1, r * 0.1, head);
  }
  return { root, hips, torso, head, legs, arms };
}

