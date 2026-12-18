/*
  The bike: arcade physics in the spirit of open-world skate and bike games.
  Momentum, rolling downhill, launching off crests, soft landings. You never crash.
  All feel values are in CONFIG.
*/
import * as THREE from "./vendor/three.min.js";
import { PAPER, INK } from "./world.js";

const CONFIG = {
  cruise: 9,          // m/s top speed when pedalling (≈ 32 km/h)
  sprint: 16,         // m/s top speed with Shift (≈ 58 km/h)
  pedal: 5,           // m/s² acceleration
  pedalSprint: 8,
  brake: 11,          // m/s² with S
  reverse: 2.5,       // m/s backwards when holding S
  roll: 0.35,         // m/s² rolling resistance
  drag: 0.004,        // air resistance
  slope: 6,           // how much hills speed you up or slow you down
  turn: 1.9,          // rad/s steering at low speed
  airTurn: 0.4,       // share of steering left in the air
  gravity: 22,        // m/s², a bit more than real for a snappy arc
  jump: 7.5,          // m/s upwards on Space
  eye: 1.6,           // camera height above the ground
  radius: 0.6,        // size of the bike for collisions
  fov: 72
};

const damp = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));

export class Bike {
  constructor(world, camera) {
    this.world = world;
    this.camera = camera;
    camera.rotation.order = "YXZ";
    this.pos = { x: world.start.x, z: world.start.z };
    this.y = world.ground(this.pos.x, this.pos.z);
    this.vy = 0;
    this.yaw = world.start.yaw;
    this.speed = 0;
    this.steer = 0;
    this.grounded = true;
    this.view = { pitch: 0, roll: 0, dip: 0, bob: 0, fov: CONFIG.fov };
    this.bars = handlebars();
    camera.add(this.bars);
  }

  // Narrow (portrait) screens: smaller handlebars so the grips stay in view.
  fit(aspect) { this.bars.children[0].scale.setScalar(Math.min(1, aspect / 1.5)); }

  get kmh() { return Math.abs(this.speed) * 3.6; }

  update(dt, input) {
    const C = CONFIG, w = this.world;
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const slope = (w.ground(this.pos.x + fx, this.pos.z + fz) - w.ground(this.pos.x - fx, this.pos.z - fz)) / 2;

    /* speed along the ground */
    const top = input.sprint ? C.sprint : C.cruise;
    if (input.forward && this.speed < top) this.speed += (input.sprint ? C.pedalSprint : C.pedal) * dt;
    else if (input.back) this.speed -= (this.speed > 0 ? C.brake : C.pedal) * dt;
    else this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), C.roll * dt);
    if (this.grounded) this.speed -= slope * C.slope * dt;
    this.speed -= C.drag * this.speed * Math.abs(this.speed) * dt;
    this.speed = Math.max(-C.reverse, this.speed);

    /* steering: quick at low speed, calmer when fast, little control in the air */
    this.steer = damp(this.steer, input.steer, 8, dt);
    const grip = Math.min(1, Math.abs(this.speed) / 2 + 0.3) / (1 + Math.abs(this.speed) * 0.05);
    this.yaw += this.steer * C.turn * grip * (this.grounded ? 1 : C.airTurn) * Math.sign(this.speed || 1) * dt;

    this.pos.x += fx * this.speed * dt;
    this.pos.z += fz * this.speed * dt;

    /* stay inside the map and out of buildings */
    const edge = w.size / 2 - 20;
    this.pos.x = Math.max(-edge, Math.min(edge, this.pos.x));
    this.pos.z = Math.max(-edge, Math.min(edge, this.pos.z));
    const hit = w.colliders.resolve(this.pos, C.radius, this.y);
    if (hit) { // head-on loses speed, a glancing touch just slides along the wall
      const along = Math.abs(hit.x * fx + hit.z * fz);
      this.speed *= 1 - along * 0.8;
    }

    /* up and down */
    const ground = w.ground(this.pos.x, this.pos.z);
    if (this.grounded) {
      const fly = this.y + this.vy * dt - 0.5 * C.gravity * dt * dt;
      if (input.jump) {
        this.vy = Math.max(this.vy, 0) + C.jump;
        this.grounded = false;
      } else if (fly > ground + 0.12 && this.vy > 0.5) {
        this.grounded = false; // the ground drops away faster than we fall: take off
      } else {
        this.vy = dt > 0 ? (ground - this.y) / dt : 0;
        this.y = ground;
      }
    }
    if (!this.grounded) {
      this.vy -= C.gravity * dt;
      this.y += this.vy * dt;
      if (this.y <= ground) {
        this.view.dip = Math.min(0.6, -this.vy * 0.04); // soft knees on landing
        this.y = ground;
        this.vy = 0;
        this.grounded = true;
      }
    }

    this.updateCamera(dt, slope, input);
  }

  updateCamera(dt, slope, input) {
    const v = this.view, cam = this.camera, speed = Math.abs(this.speed);
    v.pitch = damp(v.pitch, this.grounded ? Math.atan(slope) * 0.7 : Math.atan(this.vy * 0.03), 5, dt);
    v.roll = damp(v.roll, -this.steer * Math.min(1, speed / 8) * 0.1, 6, dt);
    v.dip = damp(v.dip, 0, 6, dt);
    v.bob += speed * dt * (this.grounded && input.forward ? 1.1 : 0);
    v.fov = damp(v.fov, CONFIG.fov + Math.min(1, speed / CONFIG.sprint) * 10, 3, dt);

    cam.position.set(this.pos.x, this.y + CONFIG.eye - v.dip + Math.sin(v.bob) * 0.025, this.pos.z);
    cam.rotation.set(v.pitch - 0.08, this.yaw, v.roll + Math.sin(v.bob * 0.5) * 0.004);
    if (Math.abs(cam.fov - v.fov) > 0.01) { cam.fov = v.fov; cam.updateProjectionMatrix(); }

    this.bars.rotation.set(0, this.steer * 0.35, -v.roll * 0.5);
    this.bars.position.y = -0.42 - v.dip * 0.15 + Math.sin(v.bob * 2) * 0.004;
  }
}

/* Handlebars in front of the camera, drawn like everything else: paper with an ink outline. */
function handlebars() {
  const shape = new THREE.Shape();
  // outer outline of stem, bar and grips
  const outline = [[0.03, -0.25], [0.03, -0.04], [0.13, -0.04], [0.25, -0.018], [0.33, -0.005], [0.4, -0.005],
    [0.4, 0.035], [0.33, 0.035], [0.25, 0.02], [0.13, -0.012], [-0.13, -0.012], [-0.25, 0.02], [-0.33, 0.035],
    [-0.4, 0.035], [-0.4, -0.005], [-0.33, -0.005], [-0.25, -0.018], [-0.13, -0.04], [-0.03, -0.04], [-0.03, -0.25]];
  shape.moveTo(...outline[0]);
  outline.slice(1).forEach(p => shape.lineTo(...p));
  const fill = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: PAPER, depthTest: false }));
  const line = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.ShapeGeometry(shape)),
    new THREE.LineBasicMaterial({ color: INK, depthTest: false })
  );
  // grip stripes
  const grips = [];
  for (const s of [-1, 1]) for (let x = 0.345; x < 0.4; x += 0.012) grips.push(s * x, -0.005, 0, s * x, 0.035, 0);
  const gripGeo = new THREE.BufferGeometry();
  gripGeo.setAttribute("position", new THREE.Float32BufferAttribute(grips, 3));
  const gripLines = new THREE.LineSegments(gripGeo, line.material);

  const bars = new THREE.Group();
  const tilt = new THREE.Group(); // tipped back so the bar is seen slightly from above
  tilt.rotation.x = -0.9;
  tilt.position.z = -0.62;
  tilt.add(fill, line, gripLines);
  bars.add(tilt);
  bars.traverse(o => { o.renderOrder = 10; o.frustumCulled = false; });
  return bars;
}
