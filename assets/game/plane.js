/*
  The pink paper plane: flight physics and the camera that follows it.

  One button, like the old one-tap phone games, but smooth:
  - Holding W is a gentle draft: it pushes the plane forward and lifts it, so it climbs.
  - Let go and it glides down, slowly at first, faster the slower it gets. Touch the floor and you crash.
  - Lift grows with speed: a fast plane sinks gently, a slow one drops. Falling turns height back into speed.
  - Turning comes from banking: the steeper the bank and the slower you fly, the tighter the turn.
  - Every can gives a boost: extra speed and a little hop.
  All feel values are in CONFIG.
*/
import * as THREE from "./vendor/three.min.js";
import { INK, PINK, PAPER, damp, clamp } from "./sketch.js";
import { isFree, ceilingAt } from "./studio.js";

const CONFIG = {
  gravity: 9.81,
  cruise: 4.0,       // m/s at which the plane glides almost level
  thrust: 2.6,       // m/s² forward push while W is held
  drag: 0.08,        // air drag: with W held the plane settles at about 5.7 m/s
  climb: 1.3,        // m/s upwards while W is held
  climbEase: 2.5,    // how quickly it reaches that climb (higher = snappier)
  headroom: 0.7,     // W stops lifting this far below the ceiling (keeps you under the beams)
  glide: 0.85,       // share of gravity that lift cancels at cruise speed when you let go
  maxFall: 4,        // m/s
  diveGain: 0.35,    // share of falling speed turned into forward speed
  maxSpeed: 11,
  boost: 2.6,        // m/s added by each can
  boostHop: 1.6,     // m/s upwards from each can
  boostPush: 6,      // m/s² extra push for boostTime seconds after a can
  boostTime: 1.3,
  maxRoll: 0.95,     // rad (about 55°) at full A / D
  rollRate: 5,
  maxTurn: 2.8,      // rad/s
  scale: 0.55,       // size of the plane model (1 = a real A4 dart)
  radius: 0.06,      // size of the plane for collisions
  throwSpeed: 4.6,   // speed when it leaves your hand
  camBack: 0.95, camUp: 0.28, fov: 66
};

export class Plane {
  constructor(camera) {
    this.camera = camera;
    this.model = paperPlane();
    this.model.scale.setScalar(CONFIG.scale);
    this.shadow = planeShadow();
    this.trail = new Trail();
    this.group = new THREE.Group();
    this.group.add(this.model, this.shadow, this.trail.lines);
    this.pos = new THREE.Vector3();
    this.fwd = new THREE.Vector3();
    this.cam = { pos: new THREE.Vector3(), safe: new THREE.Vector3(), fov: CONFIG.fov, shake: 0 };
  }

  // Put the plane down (on the fridge) facing yaw, waiting to be thrown.
  place(pos, yaw) {
    this.pos.copy(pos);
    Object.assign(this, { yaw, pitch: 0, roll: 0, speed: 0, vy: 0, boostLeft: 0, flying: false, crashed: false });
    this.trail.clear();
    this.pose();
    this.cam.pos.copy(this.chasePoint());
    this.cam.safe.copy(this.cam.pos);
  }

  throw() {
    this.flying = true;
    this.speed = CONFIG.throwSpeed;
    this.vy = 0.6;
  }

  boost() {
    this.speed = Math.min(CONFIG.maxSpeed, this.speed + CONFIG.boost);
    this.boostLeft = CONFIG.boostTime;
    this.vy = Math.max(this.vy, 0) + CONFIG.boostHop;
    this.cam.fov += 9;
  }

  get kmh() { return this.speed * 3.6; }

  update(dt, input) {
    if (!this.flying || this.crashed) return this.pose();
    const C = CONFIG;

    /* up and down: W lifts towards a gentle climb, letting go glides down */
    const lift = Math.min(1, (this.speed / C.cruise) ** 2) * Math.cos(this.roll * 0.6); // a steep bank carries a little less
    const headroom = clamp((ceilingAt(this.pos.z) - C.headroom - this.pos.y) / 0.6, -0.5, 1); // eases off under the ceiling
    if (input.fly) this.vy = damp(this.vy, C.climb * headroom, C.climbEase, dt);
    else this.vy -= C.gravity * (1 - C.glide * lift) * dt;
    this.vy = Math.max(this.vy, -C.maxFall);

    /* speed: the draft, the boost, air drag, and falling turned into speed */
    this.boostLeft = Math.max(0, this.boostLeft - dt);
    const push = (input.fly ? C.thrust : 0) + (this.boostLeft > 0 ? C.boostPush : 0);
    this.speed += (push + Math.max(0, -this.vy) * C.diveGain - C.drag * this.speed ** 2) * dt;
    this.speed = clamp(this.speed, 0, C.maxSpeed);
    this.pitch = Math.atan2(this.vy, Math.max(this.speed, 0.5)); // the nose follows the flight path

    /* bank and turn */
    this.roll = damp(this.roll, input.steer * C.maxRoll, C.rollRate, dt);
    this.yaw += clamp(C.gravity * Math.tan(this.roll) / Math.max(this.speed, 1.5), -C.maxTurn, C.maxTurn) * dt;

    this.move(dt);
    this.pose();
    this.trail.add(this.model, this.speed / C.maxSpeed);
  }

  /* Move one axis at a time, so the plane slides along walls instead of sticking to them. */
  move(dt) {
    forward(this.yaw, this.pitch, this.fwd);
    const hx = -Math.sin(this.yaw), hz = -Math.cos(this.yaw);
    const step = [hx * this.speed * dt, this.vy * dt, hz * this.speed * dt];
    const r = CONFIG.radius, p = this.pos;
    ["x", "y", "z"].forEach((axis, i) => {
      const before = p[axis];
      p[axis] += step[i];
      if (isFree(p, r)) return;
      p[axis] = before;
      if (axis === "y") {
        if (step[1] < 0 && p.y < r + 0.05) this.crashed = true; // touched the floor
        else if (step[1] < 0) this.vy = 0.4;                      // skims over a desk or the fridge
        else { this.vy = -0.3; this.speed *= 0.9; }               // bumps the ceiling
        return;
      }
      // wall: bounce off, losing more speed the more head-on it was
      const n = { x: axis === "x" ? -Math.sign(step[0]) : 0, z: axis === "z" ? -Math.sign(step[2]) : 0 };
      const dot = hx * n.x + hz * n.z;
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
    this.shadow.scale.setScalar(CONFIG.scale * (1 + h * 0.35));
    this.shadow.material.opacity = 0.16 / (1 + h * 0.8);
  }

  chasePoint() {
    return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw))
      .multiplyScalar(CONFIG.camBack).add(this.pos).setY(this.pos.y + CONFIG.camUp - this.pitch * 0.25);
  }

  // Third person camera: trails the plane with a little lag, never through a wall.
  updateCamera(dt, timeScale = 1) {
    const cam = this.camera, c = this.cam;
    c.pos.lerp(this.chasePoint(), 1 - Math.exp(-9 * dt));
    // blocked? duck under the ceiling or a beam, else move closer, else keep the last good spot
    const safe = c.pos.clone();
    for (let i = 0; i < 16 && !isFree(safe, 0.1); i++) safe.y -= 0.08;
    if (!isFree(safe, 0.1)) {
      const behind = safe.clone();
      for (let t = 0.9; t > 0.2 && !isFree(safe, 0.08); t -= 0.1) safe.lerpVectors(this.pos, behind, t);
    }
    if (isFree(safe, 0.05)) c.safe.copy(safe); else safe.copy(c.safe);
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
