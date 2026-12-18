/*
  Easter egg 3: "Out of El Tony", a paper plane flight through our studio.
  Opened by clicking "Do you dare?" in the footer (see main.js). Nothing here loads before that.

  fly(trigger)  zooms into the clicked text, plays the fridge intro and starts the game.
  Collect all 10 cans: slow motion, the picture warps back to the website and you wake up.
  Hold W to rise, let go to sink; touch anything and you crash. Esc opens the menu, Enter quits.
*/
import * as THREE from "./vendor/three.min.js";
import { PAPER } from "./sketch.js";
import { buildStudio, PLAN } from "./studio.js";
import { Plane } from "./plane.js";
import { Cans } from "./cans.js";
import { Intro, SCRIPT } from "./intro.js";

const KEYS = {
  fly: ["KeyW", "ArrowUp", "Space"], left: ["KeyA", "ArrowLeft"], right: ["KeyD", "ArrowRight"]
};
const SLOWMO = 0.12;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let running = false; // one game at a time: a second click does nothing

export async function fly(trigger) {
  if (running) return;
  running = true;
  const ui = buildUi(PLAN.cans.length);
  await loadCss(new URL("./flight.css", import.meta.url));
  await zoom(trigger, ui.root, true);

  /* ---------- Renderer, scene, actors ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas: ui.canvas, antialias: true });
  renderer.setClearColor(PAPER);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(PAPER, 5, 22);
  const camera = new THREE.PerspectiveCamera(74, 1, 0.005, 40);
  const studio = buildStudio();
  const plane = new Plane(camera);
  const cans = new Cans(PLAN.cans);
  const intro = new Intro(studio.door, studio.fridgeEye);
  scene.add(studio.group, plane.group, cans.group, intro.group);
  const { start } = studio;
  plane.place(start.pos, start.yaw);

  const resize = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  resize();
  addEventListener("resize", resize);

  /* ---------- State: intro → ready → flying → crashed or won ---------- */
  let state = "intro", introTime = 0, paused = false, timeScale = 1, clock = 0;
  const setState = s => { state = s; ui.root.dataset.state = s; };
  setState("intro");

  function retry() {
    plane.place(start.pos, start.yaw);
    cans.reset();
    ui.count.textContent = 0;
    setState("ready");
  }

  /* ---------- Input ---------- */
  const held = new Set();
  const onKey = e => {
    const down = e.type === "keydown";
    e.stopPropagation(); // keep the site's own key easter eggs quiet while playing
    if (down && e.code === "Escape") { if (state !== "won") setPaused(!paused); e.preventDefault(); return; }
    if (down && e.code === "Enter") {
      e.preventDefault();
      if (paused) quit();
      else if (state === "intro") introTime = SCRIPT.end;
      else if (state === "crashed") retry();
      return;
    }
    if (!Object.values(KEYS).flat().includes(e.code)) return;
    e.preventDefault();
    if (down) held.add(e.code); else held.delete(e.code);
    if (down && state === "ready" && KEYS.fly.includes(e.code)) { plane.throw(); setState("flying"); }
  };
  addEventListener("keydown", onKey, true);
  addEventListener("keyup", onKey, true);
  const onBlur = () => held.clear();
  addEventListener("blur", onBlur);
  ui.quit.addEventListener("click", () => quit());
  ui.resume.addEventListener("click", () => setPaused(false));

  const isHeld = name => KEYS[name].some(k => held.has(k));
  const readInput = () => ({
    fly: isHeld("fly"),
    steer: (isHeld("left") ? 1 : 0) - (isHeld("right") ? 1 : 0)
  });

  function setPaused(on) {
    paused = on;
    ui.menu.hidden = !on;
    held.clear();
    if (on) ui.quit.focus({ preventScroll: true });
  }

  /* ---------- Loop: fixed physics steps, one render per frame ----------
     Slow motion shrinks each step instead of skipping steps, so it stays as smooth as normal speed. */
  const STEP = 1 / 120;
  let last = performance.now(), acc = 0, shown = {};
  renderer.setAnimationLoop(now => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (paused) return renderer.render(scene, camera);

    if (state === "intro") {
      introTime += dt;
      intro.update(introTime, camera, plane);
      const text = intro.text(introTime);
      if (text.caption !== shown.caption) ui.caption.textContent = shown.caption = text.caption;
      if (text.task !== shown.task) ui.task.classList.toggle("is-on", shown.task = text.task);
      cans.update(0, introTime, null);
      if (introTime >= SCRIPT.end) {
        ui.caption.textContent = "";
        ui.task.classList.remove("is-on");
        setState("ready");
      }
    } else {
      acc += dt;
      while (acc >= STEP) {
        const step = STEP * timeScale;
        clock += step;
        plane.update(step, readInput());
        const got = cans.update(step, clock, state === "flying" ? plane.pos : null);
        if (got) collected();
        acc -= STEP;
      }
      if (state === "flying" && plane.crashed) setState("crashed");
      plane.updateCamera(dt, timeScale);
    }
    renderer.render(scene, camera);
  });
  ui.root.classList.add("is-ready");

  function collected() {
    plane.boost();
    ui.count.textContent = PLAN.cans.length - cans.left;
    ui.count.animate([{ transform: "scale(1.6)", color: "var(--pink)" }, { transform: "scale(1)" }], { duration: 500, easing: "ease-out" });
    if (cans.left === 0) win();
  }

  /* ---------- Won: slow motion, warp back to the site, wake up ---------- */
  async function win() {
    setState("won");
    held.clear();
    const t0 = performance.now();
    await new Promise(resolve => { // ease into slow motion, stay there a moment
      const tick = () => {
        const t = performance.now() - t0;
        const k = Math.min(1, t / 700);
        timeScale = 1 + (SLOWMO - 1) * k * k * (3 - 2 * k); // smoothstep into slow motion
        if (t < 2600) requestAnimationFrame(tick); else resolve();
      };
      tick();
    });
    await warp(ui);
    cleanUp();
    close();
    trigger.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduce ? 1 : 1800, delay: reduce ? 0 : 1200, easing: "ease-out", fill: "backwards" });
    await wakeUp();
  }

  /* ---------- Quit: zoom back out and free everything ---------- */
  let quitting = false;
  async function quit() {
    if (quitting) return;
    quitting = true;
    await zoom(trigger, ui.root, false);
    cleanUp();
    close();
  }

  function cleanUp() {
    renderer.setAnimationLoop(null);
    removeEventListener("keydown", onKey, true);
    removeEventListener("keyup", onKey, true);
    removeEventListener("blur", onBlur);
    removeEventListener("resize", resize);
    scene.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
    renderer.dispose();
    renderer.forceContextLoss();
  }

  function close() {
    ui.root.remove();
    document.documentElement.classList.remove("is-playing");
    trigger.style.visibility = "";
    trigger.focus({ preventScroll: true });
    running = false;
  }
}

/* The page's text grows until you are "inside" it, then the game fades in. Reversed on quit. */
async function zoom(trigger, root, enter) {
  const r = trigger.getBoundingClientRect();
  const ghost = trigger.cloneNode(true);
  ghost.className += " game-ghost";
  Object.assign(ghost.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  document.body.append(ghost);
  trigger.style.visibility = "hidden";
  if (enter) { document.body.append(root); document.documentElement.classList.add("is-playing"); }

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
  if (!enter) trigger.style.visibility = ""; // show the real text first, then drop the copy: no flicker
  ghost.remove();
}

/* The slowed-down picture stretches, blurs and pulls away, while the eyes close. */
async function warp(ui) {
  const time = reduce ? 1 : 1500;
  ui.root.append(ui.lids);
  await Promise.all([
    ui.canvas.animate(
      [{ transform: "scale(1)", filter: "blur(0) brightness(1)" }, { transform: "scale(1.15) rotate(-2deg)", filter: "blur(3px) brightness(1.05)", offset: 0.5 }, { transform: "scale(2.6) rotate(6deg)", filter: "blur(26px) brightness(1.4)" }],
      { duration: time, easing: "cubic-bezier(.5, 0, .9, .4)", fill: "forwards" }
    ).finished,
    lids(ui.lids, [0, 0.15, 1], time, [0, 0.5, 1])
  ]);
}

/* Back on the website, eyes opening like waking up: a slow half-open, a blink, then fully awake. */
async function wakeUp() {
  const el = lidsElement();
  el.classList.add("is-waking");
  document.body.append(el);
  const blur = el.querySelector(".lids__blur");
  const time = reduce ? 1 : 3200;
  await Promise.all([
    lids(el, [1, 0.55, 0.5, 1, 0.3, 0], time, [0, 0.25, 0.42, 0.55, 0.75, 1]),
    blur.animate([{ backdropFilter: "blur(14px)" }, { backdropFilter: "blur(6px)", offset: 0.5 }, { backdropFilter: "blur(0px)" }], { duration: time, fill: "forwards" }).finished
  ]);
  el.remove();
}

// Animate how closed the two eyelids are: 0 open, 1 shut.
function lids(el, closed, duration, offsets) {
  const frames = closed.map((c, i) => ({ transform: `scaleY(${c})`, offset: offsets[i] }));
  const opts = { duration, easing: "ease-in-out", fill: "forwards" };
  return Promise.all([...el.querySelectorAll(".lids__lid")].map(lid => lid.animate(frames, opts).finished));
}

function lidsElement() {
  const el = document.createElement("div");
  el.className = "lids";
  el.innerHTML = `<div class="lids__blur"></div><i class="lids__lid lids__lid--top"></i><i class="lids__lid lids__lid--bottom"></i>`;
  return el;
}

function buildUi(total) {
  const root = document.createElement("div");
  root.className = "game";
  root.setAttribute("role", "application");
  root.setAttribute("aria-label", "Paper plane game in the Pink Room studio. Hold W to rise, let go to sink, A and D to turn, Escape for the menu.");
  root.innerHTML = `
    <canvas class="game__canvas"></canvas>
    <p class="game__place label">Pink Room Studio</p>
    <p class="game__hud label"><span>El Tony</span> <b data-count>0</b> / ${total}</p>
    <p class="game__caption" data-caption aria-live="polite"></p>
    <div class="game__task" data-task><p class="label">Task</p><p class="game__big">Collect all ${total} El&nbsp;Tony cans</p></div>
    <p class="game__skip label">Enter to skip</p>
    <p class="game__hint label">Press W to fly out · Hold W to rise, let go to sink · A D turn · Don't touch anything · Esc menu</p>
    <div class="game__crash"><p class="game__big">Crashed</p><p class="label">Don't touch walls, floor or furniture · Enter to fly again</p></div>
    <p class="game__touch label">This one needs a keyboard. Try it on a computer.</p>
    <div class="game__menu" hidden>
      <button class="game__quit" data-quit>Quit</button>
      <p class="label">Enter to quit · <button data-resume>Fly on (Esc)</button></p>
    </div>`;
  const $ = s => root.querySelector(s);
  return {
    root, canvas: $("canvas"), menu: $(".game__menu"), quit: $("[data-quit]"), resume: $("[data-resume]"),
    count: $("[data-count]"), caption: $("[data-caption]"), task: $("[data-task]"), lids: lidsElement()
  };
}

function loadCss(href) {
  if (document.querySelector(`link[href="${href}"]`)) return Promise.resolve();
  return new Promise(resolve => {
    const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href });
    link.onload = link.onerror = resolve;
    document.head.append(link);
  });
}
