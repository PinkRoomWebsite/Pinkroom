/*
  The pink paper plane: flight physics and the camera that follows it.

  The model is the one most arcade flight games use, because it feels real and stays fun:
  - Holding W pushes the plane (a gentle draft). Let go and drag eats the speed.
  - Lift grows with speed squared. Too slow and the nose drops, the plane sinks and crashes.
  - Diving trades height for speed, climbing trades speed for height (a dive gives a bit more than it should, like in most games).
  - Turning comes from banking: the steeper the bank and the slower you fly, the tighter the turn.
  - Every can gives a boost: extra speed now and a push for a moment.
  All feel values are in CONFIG.
*/
import * as THREE from "./vendor/three.min.js";
import { INK, PINK, PAPER, damp, clamp } from "./sketch.js";
import { isFree } from "./studio.js";

const CONFIG = {
  gravity: 9.81,
  cruise: 4.6,       // m/s at which lift carries the plane level
  thrust: 4.2,       // m/s² while W is held
  drag: 0.13,        // air drag: with W held the plane settles at about 5.7 m/s
  diveGain: 1.4,     // a dive speeds you up 1.4 × more than real gravity would
  maxSpeed: 11,
  boost: 2.6,        // m/s added by each can
  boostPush: 6,      // m/s² extra push for boostTime seconds after a can
  boostTime: 1.3,
  pitchRate: 1.6,    // rad/s with Space / S
  maxPitch: 0.9,
  glidePitch: -0.45, // where the nose goes when you let go of W
  maxRoll: 0.95,     // rad (about 55°) at full A / D
  rollRate: 5,
  maxTurn: 2.8,      // rad/s
  radius: 0.1,       // size of the plane for collisions
  throwSpeed: 4.6,   // speed when it leaves your hand
  camBack: 0.95, camUp: 0.28, fov: 66
};

export class Plane {
  constructor(camera) {
    this.camera = camera;
    this.model = paperPlane();
    this.shadow = planeShadow();
    this.trail = new Trail();
    this.group = new THREE.Group();
    this.group.add(this.model, this.shadow, this.trail.lines);
    this.pos = new THREE.Vector3();
    this.fwd = new THREE.Vector3();
    this.cam = { pos: new THREE.Vector3(), fov: CONFIG.fov, shake: 0 };
  }

  // Put the plane down (on the fridge) facing yaw, waiting to be thrown.
  place(pos, yaw) {
    this.pos.copy(pos);
    Object.assign(this, { yaw, pitch: 0, roll: 0, speed: 0, fall: 0, boostLeft: 0, flying: false, crashed: false });
    this.trail.clear();
    this.pose();
    this.cam.pos.copy(this.chasePoint());
  }

  throw() {
    this.flying = true;
    this.speed = CONFIG.throwSpeed;
    this.pitch = 0.12;
  }

  boost() {
    this.speed = Math.min(CONFIG.maxSpeed, this.speed + CONFIG.boost);
    this.boostLeft = CONFIG.boostTime;
    this.fall = 0;
    this.cam.fov += 9;
  }

  get kmh() { return this.speed * 3.6; }

  update(dt, input) {
    if (!this.flying || this.crashed) return this.pose();
    const C = CONFIG;

    /* lift: 1 means it carries the plane, below 1 it sinks */
    const lift = Math.min(1.2, (this.speed / C.cruise) ** 2);
    const carry = Math.min(1, lift) * Math.cos(this.roll * 0.6); // a steep bank carries a little less

    /* pitch: your input, the plane levelling itself while pushed, the nose dropping when slow or let go */
    if (input.pitch) this.pitch += input.pitch * C.pitchRate * dt;
    else this.pitch = damp(this.pitch, input.fly ? 0 : C.glidePitch, input.fly ? 1 : 0.9, dt);
    this.pitch -= (1 - Math.min(1, lift)) * 2 * dt;
    this.pitch = clamp(this.pitch, -C.maxPitch, C.maxPitch);

    /* speed along the nose */
    this.boostLeft = Math.max(0, this.boostLeft - dt);
    const push = (input.fly ? C.thrust : 0) + (this.boostLeft > 0 ? C.boostPush : 0);
    const slope = -C.gravity * Math.sin(this.pitch) * (this.pitch < 0 ? C.diveGain : 1);
    this.speed = clamp(this.speed + (push + slope - C.drag * this.speed ** 2) * dt, 0, C.maxSpeed);

    /* sinking whatever lift is missing, settling again once it is back */
    this.fall += C.gravity * (1 - carry) * dt;
    this.fall *= Math.exp(-3 * carry * dt);

    /* bank and turn */
    this.roll = damp(this.roll, input.steer * C.maxRoll, C.rollRate, dt);
    this.yaw += clamp(C.gravity * Math.tan(this.roll) / Math.max(this.speed, 1.5), -C.maxTurn, C.maxTurn) * dt;

    this.move(dt);
    this.pose();
    this.trail.add(this.model, this.speed / C.maxSpeed);
  }

  /* Move one axis at a time, so the plane slides along walls instead of sticking to them. */
  move(dt) {
    const f = forward(this.yaw, this.pitch, this.fwd);
    const step = [f.x * this.speed * dt, f.y * this.speed * dt - this.fall * dt, f.z * this.speed * dt];
    const r = CONFIG.radius, p = this.pos;
    ["x", "y", "z"].forEach((axis, i) => {
      const before = p[axis];
      p[axis] += step[i];
      if (isFree(p, r)) return;
      p[axis] = before;
      if (axis === "y") {
        if (step[1] < 0 && p.y < r + 0.05) this.crashed = true; // touched the floor
        else if (step[1] < 0) { this.fall = 0; this.pitch = Math.max(this.pitch, 0.1); } // skims over a top
        else { this.pitch = Math.min(this.pitch, -0.15); this.speed *= 0.85; }        // ceiling
        return;
      }
      // wall: bounce off, losing more speed the more head-on it was
      const n = { x: axis === "x" ? -Math.sign(step[0]) : 0, z: axis === "z" ? -Math.sign(step[2]) : 0 };
      const hx = -Math.sin(this.yaw), hz = -Math.cos(this.yaw), dot = hx * n.x + hz * n.z;
      const rx = hx - 1.6 * dot * n.x, rz = hz - 1.6 * dot * n.z;
      this.yaw = Math.atan2(-rx, -rz);
      this.speed *= 1 - 0.55 * Math.abs(dot);
      this.cam.shake = Math.max(this.cam.shake, Math.abs(dot) * 0.6);
    });
  }

  pose() {
    this.model.position.copy(this.pos);
    this.model.rotation.set(this.pitch, this.yaw, this.roll, "YXZ");
    // shadow straight below on the floor: larger and fainter the higher the plane is
    const h = this.pos.y;
    this.shadow.position.set(this.pos.x, 0.012, this.pos.z);
    this.shadow.rotation.y = this.yaw;
    this.shadow.scale.setScalar(1 + h * 0.35);
    this.shadow.material.opacity = 0.16 / (1 + h * 0.8);
  }

  chasePoint() {
    return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw))
      .multiplyScalar(CONFIG.camBack).add(this.pos).setY(this.pos.y + CONFIG.camUp - this.pitch * 0.25);
  }

  // Third person camera: trails the plane with a little lag, never through a wall.
  updateCamera(dt, timeScale = 1) {
    const cam = this.camera, c = this.cam;
    c.pos.lerp(this.chasePoint(), 1 - Math.exp(-7 * dt));
    const safe = c.pos.clone();
    for (let t = 1; t > 0 && !isFree(safe, 0.06); t -= 0.1) safe.lerpVectors(this.pos, c.pos, t);
    cam.position.copy(safe);
    if (c.shake > 0.01) {
      cam.position.x += (Math.random() - 0.5) * c.shake * 0.05;
      cam.position.y += (Math.random() - 0.5) * c.shake * 0.05;
      c.shake = damp(c.shake, 0, 8, dt);
    }
    cam.lookAt(this.fwd.clone().multiplyScalar(0.6).add(this.pos));
    cam.rotateZ(this.roll * 0.25);
    c.fov = damp(c.fov, CONFIG.fov + Math.min(1, this.speed / CONFIG.maxSpeed) * 16, 3 * timeScale + 1, dt);
    if (Math.abs(cam.fov - c.fov) > 0.01) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
  }
}

function forward(yaw, pitch, out) {
  const cp = Math.cos(pitch);
  return out.set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp);
}

/* ---------- Looks ---------- */

// Classic dart: two wings and the folded keel, pink paper with ink edges. Nose points to -z.
const NOSE = [0, 0, -0.16], LEFT = [-0.11, 0.02, 0.12], RIGHT = [0.11, 0.02, 0.12], SPINE = [0, 0, 0.12], KEEL = [0, -0.045, 0.12];

function paperPlane() {
  const tris = (...pts) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flat(), 3));
    return g;
  };
  const wing = new THREE.MeshBasicMaterial({ color: PINK, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const keel = wing.clone();
  keel.color = PINK.clone().lerp(INK, 0.18);
  const ink = new THREE.LineBasicMaterial({ color: INK });
  const outline = tris(NOSE, LEFT, LEFT, SPINE, SPINE, RIGHT, RIGHT, NOSE, NOSE, SPINE, NOSE, KEEL, KEEL, SPINE);

  const plane = new THREE.Group();
  plane.add(
    new THREE.Mesh(tris(NOSE, LEFT, SPINE, NOSE, SPINE, RIGHT), wing),
    new THREE.Mesh(tris(NOSE, SPINE, KEEL), keel),
    new THREE.LineSegments(outline, ink)
  );
  return plane;
}

function planeShadow() {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.16, -0.11, 0, 0.12, 0.11, 0, 0.12], 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide }));
}

/* Thin pink lines from the wing tips when you are fast, fading into the paper. */
class Trail {
  constructor(length = 36) {
    this.length = length;
    this.points = [];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(length * 2 * 2 * 3), 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(length * 2 * 2 * 3), 3));
    this.lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true }));
    this.lines.frustumCulled = false;
    this.tip = new THREE.Vector3();
    this.color = new THREE.Color();
  }

  clear() { this.points.length = 0; this.write(); }

  add(model, fast) {
    model.updateMatrixWorld();
    const strength = clamp((fast - 0.45) / 0.4, 0, 1);
    this.points.unshift([this.tip.fromArray(LEFT).applyMatrix4(model.matrixWorld).toArray(), this.tip.fromArray(RIGHT).applyMatrix4(model.matrixWorld).toArray(), strength]);
    if (this.points.length > this.length) this.points.pop();
    this.write();
  }

  write() {
    const pos = this.lines.geometry.attributes.position, col = this.lines.geometry.attributes.color;
    pos.array.fill(0);
    for (let i = 1; i < this.points.length; i++) {
      const [a0, a1] = this.points[i - 1], [b0, b1, s] = this.points[i];
      const k = s * (1 - i / this.length);
      this.color.copy(PAPER).lerp(PINK, k);
      [[a0, b0], [a1, b1]].forEach(([a, b], side) => {
        const o = ((i - 1) * 2 + side) * 6;
        pos.array.set(a, o); pos.array.set(b, o + 3);
        col.array.set([this.color.r, this.color.g, this.color.b, this.color.r, this.color.g, this.color.b], o);
      });
    }
    pos.needsUpdate = col.needsUpdate = true;
  }
}
