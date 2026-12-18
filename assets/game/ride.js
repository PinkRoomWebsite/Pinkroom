/*
  Easter egg 3: a bike ride through Salzburg.
  Opened by clicking "Do you dare?" in the footer (see main.js). Nothing here loads before that.

  ride(trigger)  zooms into the clicked text, builds the world and starts riding.
  Esc opens the menu, Enter quits and zooms back out.
*/
import * as THREE from "./vendor/three.min.js";
import { loadWorld, PAPER, FOG } from "./world.js";
import { Bike } from "./bike.js";

const KEYS = {
  forward: ["KeyW", "ArrowUp"], back: ["KeyS", "ArrowDown"],
  left: ["KeyA", "ArrowLeft"], right: ["KeyD", "ArrowRight"],
  jump: ["Space"], sprint: ["ShiftLeft", "ShiftRight"]
};
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let running = false; // one ride at a time: a second click does nothing

export async function ride(trigger) {
  if (running) return;
  running = true;
  const ui = buildUi();
  const [world] = await Promise.all([
    loadWorld(new URL("./salzburg-height.bin", import.meta.url)),
    loadCss(new URL("./ride.css", import.meta.url)).then(() => zoom(trigger, ui.root, true))
  ]).catch(err => { console.error(err); close(); return []; });
  if (!world) return;

  /* ---------- Renderer, scene, bike ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas: ui.canvas, antialias: true });
  renderer.setClearColor(PAPER);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(PAPER, FOG.near, FOG.far);
  const camera = new THREE.PerspectiveCamera(72, 1, 0.05, FOG.far + 200);
  scene.add(world.group, camera);
  const bike = new Bike(world, camera);

  const resize = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    bike.fit(camera.aspect);
  };
  resize();
  addEventListener("resize", resize);

  /* ---------- Input: keyboard and touch ---------- */
  const held = new Set();
  const touch = { steer: 0, forward: false, back: false, sprint: false };
  let jump = false, paused = false;

  const onKey = e => {
    const down = e.type === "keydown";
    e.stopPropagation(); // keep the site's own key easter eggs quiet while riding
    if (down && e.code === "Escape") { setPaused(!paused); e.preventDefault(); return; }
    if (down && e.code === "Enter" && paused) { e.preventDefault(); quit(); return; }
    if (!Object.values(KEYS).flat().includes(e.code)) return;
    e.preventDefault();
    if (down) { if (e.code === "Space" && !e.repeat) jump = true; held.add(e.code); }
    else held.delete(e.code);
  };
  addEventListener("keydown", onKey, true);
  addEventListener("keyup", onKey, true);
  const onBlur = () => held.clear();
  addEventListener("blur", onBlur);
  bindTouch(ui, touch, () => { jump = true; }, () => setPaused(true));
  ui.quit.addEventListener("click", () => quit());
  ui.resume.addEventListener("click", () => setPaused(false));

  const isHeld = name => KEYS[name].some(k => held.has(k));
  const readInput = () => ({
    forward: isHeld("forward") || touch.forward,
    back: isHeld("back") || touch.back,
    steer: (isHeld("left") ? 1 : 0) - (isHeld("right") ? 1 : 0) + touch.steer,
    sprint: isHeld("sprint") || touch.sprint,
    jump
  });

  function setPaused(on) {
    paused = on;
    ui.menu.hidden = !on;
    held.clear();
    if (on) ui.quit.focus({ preventScroll: true });
  }

  /* ---------- Loop: fixed physics steps, one render per frame ---------- */
  const STEP = 1 / 120;
  let last = performance.now(), acc = 0, place = "";
  renderer.setAnimationLoop(now => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!paused) {
      acc += dt;
      while (acc >= STEP) {
        bike.update(STEP, readInput());
        jump = false;
        acc -= STEP;
      }
    }
    renderer.render(scene, camera);

    ui.speed.textContent = `${Math.round(bike.kmh)} km/h`;
    ui.alt.textContent = `${Math.round(world.altitude(bike.y))} m`;
    const here = world.placeAt(bike.pos.x, bike.pos.z);
    if (here !== place) { place = here; ui.place.textContent = here; }
  });
  ui.root.classList.add("is-ready");

  /* ---------- Quit: zoom back out and free everything ---------- */
  let quitting = false;
  async function quit() {
    if (quitting) return;
    quitting = true;
    renderer.setAnimationLoop(null);
    removeEventListener("keydown", onKey, true);
    removeEventListener("keyup", onKey, true);
    removeEventListener("blur", onBlur);
    removeEventListener("resize", resize);
    await zoom(trigger, ui.root, false);
    scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
    renderer.dispose();
    renderer.forceContextLoss();
    close();
  }

  function close() {
    ui.root.remove();
    document.documentElement.classList.remove("is-riding");
    trigger.style.visibility = "";
    trigger.focus({ preventScroll: true });
    running = false;
  }
}

/* The page's text grows until you are "inside" it, then the ride fades in. Reversed on quit. */
async function zoom(trigger, root, enter) {
  const r = trigger.getBoundingClientRect();
  const ghost = trigger.cloneNode(true);
  ghost.className += " ride-ghost";
  Object.assign(ghost.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  document.body.append(ghost);
  trigger.style.visibility = "hidden";
  if (enter) { document.body.append(root); document.documentElement.classList.add("is-riding"); }

  const time = reduce ? 1 : 1400;
  const grow = enter
    ? [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(28)", opacity: 1, offset: 0.75 }, { transform: "scale(40)", opacity: 0 }]
    : [{ transform: "scale(40)", opacity: 0 }, { transform: "scale(28)", opacity: 1, offset: 0.25 }, { transform: "scale(1)", opacity: 1 }];
  const fade = [{ opacity: 0 }, { opacity: 1 }];
  const ease = "cubic-bezier(.7, 0, .25, 1)";
  await Promise.all([
    ghost.animate(grow, { duration: time, easing: ease, fill: "forwards" }).finished,
    root.animate(enter ? fade : fade.slice().reverse(), { duration: time * 0.5, delay: enter ? time * 0.45 : 0, fill: "both" }).finished
  ]);
  ghost.remove();
  if (!enter) trigger.style.visibility = "";
}

function buildUi() {
  const root = document.createElement("div");
  root.className = "ride";
  root.setAttribute("role", "application");
  root.setAttribute("aria-label", "Bike ride through Salzburg. W A S D to ride, Space to jump, Shift to go fast, Escape for the menu.");
  root.innerHTML = `
    <canvas class="ride__canvas"></canvas>
    <p class="ride__loading label">Loading Salzburg</p>
    <p class="ride__place label" data-ride-place></p>
    <p class="ride__hud label"><span data-ride-speed>0 km/h</span><span data-ride-alt></span></p>
    <p class="ride__hint label">W A S D ride · Space jump · Shift fast · Esc menu</p>
    <div class="ride__touch" aria-hidden="true">
      <div class="ride__pad" data-ride-pad><i></i></div>
      <button class="ride__btn label" data-ride-fast>Fast</button>
      <button class="ride__btn label" data-ride-jump>Jump</button>
      <button class="ride__btn ride__btn--menu label" data-ride-menu>Menu</button>
    </div>
    <div class="ride__menu" hidden>
      <button class="ride__quit" data-ride-quit>Quit</button>
      <p class="label"><span class="ride__keys">Enter to quit · </span><button data-ride-resume>Ride on<span class="ride__keys"> (Esc)</span></button></p>
    </div>`;
  const $ = s => root.querySelector(s);
  return {
    root, canvas: $("canvas"), menu: $(".ride__menu"), quit: $("[data-ride-quit]"), resume: $("[data-ride-resume]"),
    speed: $("[data-ride-speed]"), alt: $("[data-ride-alt]"), place: $("[data-ride-place]"),
    pad: $("[data-ride-pad]"), fast: $("[data-ride-fast]"), jump: $("[data-ride-jump]"), menuBtn: $("[data-ride-menu]")
  };
}

/* Touch: drag on the left half like a joystick, buttons on the right. */
function bindTouch(ui, touch, onJump, onMenu) {
  let origin = null;
  const knob = ui.pad.firstElementChild;
  ui.pad.addEventListener("pointerdown", e => {
    origin = { x: e.clientX, y: e.clientY, id: e.pointerId };
    ui.pad.setPointerCapture(e.pointerId);
  });
  ui.pad.addEventListener("pointermove", e => {
    if (!origin || e.pointerId !== origin.id) return;
    const dx = Math.max(-60, Math.min(60, e.clientX - origin.x)), dy = Math.max(-60, Math.min(60, e.clientY - origin.y));
    touch.steer = -dx / 60;
    touch.forward = dy < -12;
    touch.back = dy > 24;
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
  });
  const release = () => { origin = null; Object.assign(touch, { steer: 0, forward: false, back: false }); knob.style.transform = ""; };
  ui.pad.addEventListener("pointerup", release);
  ui.pad.addEventListener("pointercancel", release);
  ui.jump.addEventListener("pointerdown", onJump);
  ui.fast.addEventListener("pointerdown", () => { touch.sprint = true; });
  ["pointerup", "pointercancel", "pointerleave"].forEach(t => ui.fast.addEventListener(t, () => { touch.sprint = false; }));
  ui.menuBtn.addEventListener("click", onMenu);
}

function loadCss(href) {
  if (document.querySelector(`link[href="${href}"]`)) return Promise.resolve();
  return new Promise(resolve => {
    const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href });
    link.onload = link.onerror = resolve;
    document.head.append(link);
  });
}
