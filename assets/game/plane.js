/*
  The pink paper plane: flight physics and the camera that follows it.

  A tiny dart (about 5 cm) gliding slowly through a big room. One button, like the old one-tap phone games:
  - Holding W is a gentle draft: it pushes the plane forward and lets it climb.
  - Let go and it glides down, slowly at first, faster the slower it gets.
  - Lift grows with speed: a fast plane sinks gently, a slow one drops. Falling turns height back into speed.
  - Turning comes from banking, eased in and out so curves stay smooth.
  - Every can makes it a little faster for a moment.
  - Touching anything (wall, column, furniture, floor) is a crash.
  All feel values are in this.C.
*/
import * as THREE from "./vendor/three.min.js";
import { INK, PINK, PAPER, damp, clamp } from "./sketch.js";

const CONFIG = {
  gravity: 3.2,      // m/s², the pull you feel when you let go (a light paper plane, not a stone)
  cruise: 1.1,       // m/s at which the plane glides almost level
  thrust: 0.9,       // m/s² forward push while W is held
  drag: 0.4,         // air drag: with W held the plane settles at about 1.5 m/s
  climb: 0.75,       // m/s upwards while W is held
  climbEase: 2.5,    // how quickly it reaches that climb (higher = snappier)
  powerEase: 6,      // how quickly the draft comes and goes when you press or let go of W
  headroom: 0.35,    // W stops lifting this far below the ceiling
  glide: 0.7,        // share of the pull that lift cancels at cruise speed when you let go
  maxFall: 1.2,      // m/s
  diveGain: 0.3,     // share of falling speed turned into forward speed
  maxSpeed: 2.0,
  boostPush: 3,      // m/s² extra push at the start of a boost (a can or Shift): about twice as fast
  boostTop: 1.4,     // m/s the top speed rises by at the start of a boost
  boostTime: 3,      // s until a boost has faded out completely
  maxRoll: 0.6,      // rad (about 35°) at full A / D
  rollRate: 2.5,     // how quickly it banks
  turn: 1.1,         // rad/s at full bank
  scale: 0.15,       // size of the plane model (1 = a real A4 dart, 0.15 = about 5 cm)
  radius: 0.015,     // size of the plane for collisions
  throwSpeed: 1.1,   // speed when it leaves the fridge
  camBack: 0.22, camUp: 0.055, fov: 66,
  camRadius: 0.03    // how close the camera may come to walls
};

// The same plane at another size: k = 0.3 is a plane 0.3 times as big, flying 0.3 times as fast,
// so it feels the same, just smaller (lengths and speeds scale with k, drag per metre with 1 / k).
const LENGTHS = ["gravity", "cruise", "thrust", "climb", "headroom", "maxFall", "maxSpeed", "boostPush", "boostTop",
  "scale", "radius", "throwSpeed", "camBack", "camUp", "camRadius"];
function scaled(k) {
  const c = { ...CONFIG, drag: CONFIG.drag / k };
  for (const key of LENGTHS) c[key] = CONFIG[key] * k;
  return c;
}

export class Plane {
  // world: { isFree(p, r), ceilingAt(x, z), planeScale } from the room the plane flies in
  constructor(camera, world) {
    this.camera = camera;
    this.world = world;
    this.C = scaled(world.planeScale ?? 1);
    this.model = paperPlane();
    this.model.scale.setScalar(this.C.scale);
    this.shadow = planeShadow();
    this.trail = new Trail();
    this.group = new THREE.Group();
    this.group.add(this.model, this.shadow, this.trail.lines);
    this.pos = new THREE.Vector3();
    this.fwd = new THREE.Vector3();
    this.cam = { pos: new THREE.Vector3(), safe: new THREE.Vector3(), fov: this.C.fov, shake: 0 };
  }

  // Put the plane down (on the fridge shelf) facing yaw, waiting to be thrown.
  place(pos, yaw) {
    this.pos.copy(pos);
    Object.assign(this, { yaw, pitch: 0, roll: 0, speed: 0, vy: 0, power: 0, boostLevel: 0, flying: false, crashed: false });
    this.trail.clear();
    this.pose();
    this.cam.pos.copy(this.chasePoint());
    this.cam.safe.copy(this.cam.pos);
  }

  throw() {
    this.flying = true;
    this.speed = this.C.throwSpeed;
    this.vy = 0.15 * (this.world.planeScale ?? 1);
    this.power = 1;
  }

  // A boost: full push at once, then it fades out over boostTime (eased, so it lets go gently).
  boost() {
    this.boostLevel = 1;
  }

  get kmh() { return this.speed * 3.6; }

  update(dt, input) {
    if (!this.flying || this.crashed) return this.pose();
    const C = this.C;

    /* up and down: W eases into a gentle climb, letting go glides down */
    const lift = Math.min(1, (this.speed / C.cruise) ** 2) * Math.cos(this.roll * 0.6); // a steep bank carries a little less
    const headroom = clamp((this.world.ceilingAt(this.pos.x, this.pos.z) - C.headroom - this.pos.y) / 0.4, -0.5, 1); // eases off under the ceiling
    // power eases between 0 (gliding) and 1 (W held), so pressing and letting go blend in smoothly
    this.power = damp(this.power, input.fly ? 1 : 0, C.powerEase, dt);
    const climbing = (C.climb * (input.climb ?? 1) * headroom - this.vy) * C.climbEase;
    const gliding = -C.gravity * (1 - C.glide * lift);
    this.vy += (this.power * climbing + (1 - this.power) * gliding) * dt;
    this.vy = Math.max(this.vy, -C.maxFall);

    /* speed: the draft, the boost, air drag, and falling turned into speed */
    this.boostLevel = Math.max(0, this.boostLevel - dt / C.boostTime);
    const boost = this.boostLevel * this.boostLevel * (3 - 2 * this.boostLevel); // smoothstep: strong first, soft fade
    const push = this.power * C.thrust + boost * C.boostPush;
    this.speed += (push + Math.max(0, -this.vy) * C.diveGain - C.drag * this.speed ** 2) * dt;
    this.speed = clamp(this.speed, 0, C.maxSpeed + boost * C.boostTop);
    this.pitch = Math.atan2(this.vy, Math.max(this.speed, 0.3)); // the nose follows the flight path

    /* bank and turn: the turn follows the bank, so it eases in and out */
    this.roll = damp(this.roll, input.steer * C.maxRoll, C.rollRate, dt);
    this.yaw += C.turn * (this.roll / C.maxRoll) * dt;

    this.move(dt);
    this.pose();
    this.trail.add(this.model, this.speed / C.maxSpeed);
  }

  move(dt) {
    forward(this.yaw, this.pitch, this.fwd);
    const next = this.pos.clone();
    next.x -= Math.sin(this.yaw) * this.speed * dt;
    next.z -= Math.cos(this.yaw) * this.speed * dt;
    next.y += this.vy * dt;
    if (this.world.isFree(next, this.C.radius)) return this.pos.copy(next);
    this.crashed = true; // anything in the way ends the flight
    this.cam.shake = 1;
  }

  pose() {
    this.model.position.copy(this.pos);
    this.model.rotation.set(this.pitch, this.yaw, this.roll, "YXZ");
    // shadow straight below on the floor: larger and fainter the higher the plane is
    const h = this.pos.y;
    this.shadow.position.set(this.pos.x, 0.003, this.pos.z);
    this.shadow.rotation.y = this.yaw;
    this.shadow.scale.setScalar(this.C.scale * (1 + h * 0.35 / (this.world.planeScale ?? 1)));
    this.shadow.material.opacity = 0.16 / (1 + h * 0.8);
  }

  chasePoint() {
    return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw))
      .multiplyScalar(this.C.camBack).add(this.pos).setY(this.pos.y + this.C.camUp - this.pitch * this.C.camBack * 0.35);
  }

  // Third person camera: trails the plane with a little lag, never through a wall.
  updateCamera(dt, timeScale = 1) {
    const cam = this.camera, c = this.cam, k = this.C.camRadius, free = (p, r) => this.world.isFree(p, r);
    c.pos.lerp(this.chasePoint(), 1 - Math.exp(-10 * dt * timeScale));
    // blocked? duck a little, else move closer to the plane, else keep the last good spot
    const safe = c.pos.clone();
    for (let i = 0; i < 6 && !free(safe, k); i++) safe.y -= k / 2;
    if (!free(safe, k)) {
      const behind = safe.clone();
      for (let t = 0.9; t > 0.2 && !free(safe, k); t -= 0.1) safe.lerpVectors(this.pos, behind, t);
    }
    if (free(safe, k / 2)) c.safe.copy(safe); else safe.copy(c.safe);
    cam.position.copy(safe);
    if (c.shake > 0.01) {
      cam.position.x += (Math.random() - 0.5) * c.shake * k * 0.4;
      cam.position.y += (Math.random() - 0.5) * c.shake * k * 0.4;
      c.shake = damp(c.shake, 0, 6, dt);
    }
    cam.lookAt(this.fwd.clone().multiplyScalar(this.C.camBack).add(this.pos));
    cam.rotateZ(this.roll * 0.3);
    const portrait = Math.min(1.45, Math.max(1, 1 / cam.aspect) ** 0.45); // a wider view on a phone held upright
    c.fov = damp(c.fov, (this.C.fov + Math.min(1.6, this.speed / this.C.maxSpeed) * 8) * portrait, 3 * timeScale + 1, dt);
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
