/*
  The El Tony cans to collect: navy blue cans with the gold script and a silver lid, after the real El Tony Mate look,
  drawn in the game's own style (not a copy of the logo). They float, turn slowly and carry a pink ring so you can spot them.
*/
import * as THREE from "./vendor/three.min.js";
import { INK, PINK, NAVY, GOLD, solid } from "./sketch.js";

const SIZE = 1;      // a real 33 cl can: 6.6 cm wide, 11.5 cm tall
const REACH = 0.14;  // how close the plane has to come to collect one

// A random set of n spots [x, y, z], spread at least minDist apart where possible, the first spot always first.
export function pickSpots([first, ...rest], n, minDist) {
  for (let i = rest.length - 1; i > 0; i--) { // shuffle
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  const picked = [first];
  const far = s => picked.every(p => Math.hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]) > minDist);
  for (const s of rest) if (picked.length < n && far(s)) picked.push(s);
  for (const s of rest) if (picked.length < n && !picked.includes(s)) picked.push(s); // too crowded: fill up
  return picked;
}

export class Cans {
  constructor(count) {
    this.group = new THREE.Group();
    const body = canBody();
    const ring = ringLines();
    const pinMaterial = new THREE.LineBasicMaterial({ color: PINK });
    this.items = Array.from({ length: count }, (_, i) => {
      const can = new THREE.Group();
      can.add(body.clone(), ring.clone());
      // a dashed pink line down to the floor, so you see cans from far away
      const pin = new THREE.LineSegments(new THREE.BufferGeometry(), pinMaterial);
      can.userData = { phase: i * 1.7, pin };
      this.group.add(can, pin);
      return can;
    });
  }

  // Put the cans at new spots [[x, y, z], ...], all visible again.
  reset(spots) {
    this.items.forEach((c, i) => {
      const [x, y, z] = spots[i], { pin } = c.userData;
      c.position.set(x, y, z);
      c.userData.home = y;
      c.visible = pin.visible = true;
      pin.geometry.dispose();
      pin.geometry = pinGeometry(y - 0.12);
      pin.position.set(x, 0, z);
    });
    this.left = this.items.length;
  }

  // Turns and bobs the cans; returns how many the plane picked up this step.
  update(dt, time, planePos) {
    let got = 0;
    for (const c of this.items) {
      if (!c.visible) continue;
      c.rotation.y += dt * 1.2;
      c.position.y = c.userData.home + Math.sin(time * 1.6 + c.userData.phase) * 0.02;
      c.children[1].rotation.z = time * 0.8;
      if (planePos && c.position.distanceTo(planePos) < REACH) {
        c.visible = c.userData.pin.visible = false;
        this.left--;
        got++;
      }
    }
    return got;
  }
}

function canBody() {
  const r = 0.033 * SIZE, h = 0.115 * SIZE;
  const geo = new THREE.CylinderGeometry(r, r, h, 24, 1);
  const can = solid(geo, 0xffffff);
  can.material.map = labelTexture();
  // keep only the outline at top and bottom, not the vertical seams
  can.children[0].geometry = new THREE.EdgesGeometry(geo, 30);
  // silver lid and foot, a little narrower than the body
  for (const y of [h / 2, -h / 2]) {
    const rim = solid(new THREE.CylinderGeometry(r * 0.86, r, h * 0.06, 24, 1), 0xc9ccd1, INK);
    rim.children[0].geometry = new THREE.EdgesGeometry(rim.geometry, 30);
    rim.position.y = y + Math.sign(y) * h * 0.03;
    can.add(rim);
  }
  return can;
}

// Navy label with thin gold lines, "El Tony" in a gold script and "MATE" in small caps, twice around the can.
function labelTexture() {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 512;
  const g = c.getContext("2d");
  const gold = `#${GOLD.getHexString()}`;
  g.fillStyle = `#${NAVY.getHexString()}`;
  g.fillRect(0, 0, 1024, 512);
  g.fillStyle = gold;
  for (const y of [40, 56, 452, 468]) g.fillRect(0, y, 1024, y % 2 ? 4 : 8);
  g.textAlign = "center";
  for (const x of [256, 768]) {
    g.save();
    g.translate(x, 290);
    g.rotate(-0.12);
    g.font = "132px 'PR Script', cursive";
    g.fillText("El Tony", 0, 0);
    g.restore();
    g.font = "700 44px 'Courier Prime', monospace";
    g.fillText("M A T E", x, 400);
    g.fillStyle = `#${PINK.getHexString()}`; // a small pink dot: our touch
    g.beginPath(); g.arc(x + 150, 150, 14, 0, Math.PI * 2); g.fill();
    g.fillStyle = gold;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// A dashed pink circle standing upright around the can; it spins in its plane while the can turns.
function ringLines() {
  const pts = [], n = 24, r = 0.12;
  for (let i = 0; i < n; i += 2) {
    const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
    pts.push(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(b) * r, Math.sin(b) * r, 0);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: PINK }));
}

function pinGeometry(height) {
  const pts = [];
  for (let y = 0; y < height; y += 0.1) pts.push(0, y, 0, 0, Math.min(y + 0.05, height), 0);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  return geo;
}
