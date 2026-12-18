/*
  The El Tony cans to collect: they float, turn slowly and carry a pink ring so you can spot them.
  Drawn like everything else, not as a copy of the real can.
*/
import * as THREE from "./vendor/three.min.js";
import { PAPER, INK, PINK, solid } from "./sketch.js";

const SIZE = 1.8;    // a bit larger than a real 33 cl can, so they read from across the room
const REACH = 0.38;  // how close the plane has to come to collect one

export class Cans {
  constructor(spots) {
    this.group = new THREE.Group();
    const body = canBody();
    const ring = ringLines();
    this.items = spots.map(([x, y, z], i) => {
      const can = new THREE.Group();
      can.add(body.clone(), ring.clone());
      can.position.set(x, y, z);
      can.userData = { home: y, phase: i * 1.7 };
      this.group.add(can);
      return can;
    });
    this.reset();
  }

  reset() {
    this.items.forEach(c => { c.visible = true; c.scale.setScalar(1); });
    this.left = this.items.length;
  }

  // Turns and bobs the cans; returns how many the plane picked up this step.
  update(dt, time, planePos) {
    let got = 0;
    for (const c of this.items) {
      if (!c.visible) continue;
      c.rotation.y += dt * 1.2;
      c.position.y = c.userData.home + Math.sin(time * 1.6 + c.userData.phase) * 0.06;
      c.children[1].rotation.z = time * 0.8;
      if (planePos && c.position.distanceTo(planePos) < REACH) {
        c.visible = false;
        this.left--;
        got++;
      }
    }
    return got;
  }
}

function canBody() {
  const r = 0.033 * SIZE, h = 0.115 * SIZE;
  const geo = new THREE.CylinderGeometry(r, r, h, 20, 1);
  const can = solid(geo, PAPER);
  can.material.map = labelTexture();
  can.material.color.set(0xffffff);
  // keep only the outline at top and bottom, not the 20 vertical seams
  can.children[0].geometry = new THREE.EdgesGeometry(geo, 30);
  return can;
}

// Paper label with ink type: "EL TONY" around the can, a pink band, "MATE" below.
function labelTexture() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = `#${PAPER.getHexString()}`;
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = `#${INK.getHexString()}`;
  g.fillRect(0, 0, 512, 10);
  g.fillRect(0, 118, 512, 10);
  g.fillStyle = `#${PINK.getHexString()}`;
  g.fillRect(0, 84, 512, 10);
  g.fillStyle = `#${INK.getHexString()}`;
  g.textAlign = "center";
  for (const x of [128, 384]) { // twice around the can
    g.font = "700 46px 'Courier Prime', monospace";
    g.fillText("EL TONY", x, 66);
    g.font = "400 16px 'Courier Prime', monospace";
    g.fillText("MATE", x, 112);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// A dashed pink circle standing upright around the can; it spins in its plane while the can turns.
function ringLines() {
  const pts = [], n = 24, r = 0.17;
  for (let i = 0; i < n; i += 2) {
    const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
    pts.push(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(b) * r, Math.sin(b) * r, 0);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: PINK }));
}
