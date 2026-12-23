/*
  PINK ROOM: intro on the first visit (home page only).
  A short film turns the low-poly cake into the logo mark. Then the same logo, drawn as SVG, takes over and the
  name comes in. For the flight it becomes a solid body (logo3d.js): it turns, comes closer and the viewer passes
  through it, while the pink fades to the site.
  Runs right after its markup, so the page never shows first. A click or key skips it.
  The film is made in the project folder kuchen-3d (quelle/intro.py).
*/
(() => {
  const intro = document.querySelector(".intro");
  const FILMS = { wide: { src: "assets/video/intro.mp4", w: 1280, h: 720 }, tall: { src: "assets/video/intro-phone.mp4", w: 720, h: 1280 } };
  const LOGO_AT = 2.24;   // seconds: the cake has become the flat mark
  const HOLD = 500;       // ms: the finished logo stands still
  const FLIGHT = 1500;    // ms: the logo flies past
  const FINAL_SIZE = 26;  // times larger at the end of the flight
  const PATIENCE = 2500;  // ms: on a slow connection go on without the film

  const read = (area, key) => { try { return window[area].getItem(key); } catch (e) { return null; } };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // <div class="intro" data-always> in index.html: on every load, for previews. index.html#intro plays it once more.
  const always = "always" in intro.dataset && read("sessionStorage", "pr-project") !== "1";
  const first = !read("localStorage", "pr-intro") && !location.hash && !calm;
  if (!always && !first && location.hash !== "#intro") { intro.remove(); return; } // main.js reveals the page

  const film = innerWidth < innerHeight ? FILMS.tall : FILMS.wide;
  const video = intro.querySelector("video");
  const [ground, logo, mark, ...name] = intro.querySelectorAll(".intro__ground, .intro__logo, .intro__logo i");
  const canvas = intro.querySelector("canvas");
  const fit = () => intro.style.setProperty("--s", Math.max(innerWidth / film.w, innerHeight / film.h));
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const play = (el, frames, duration, easing = "ease-out", delay = 0) => el.animate(frames, { duration, easing, delay, fill: "both" }).finished;

  const reveal = () => document.body.classList.add("is-loaded"); // the page's own entrance, see main.js

  const end = () => {
    try { localStorage.setItem("pr-intro", "1"); } catch (e) {}
    reveal();
    ["pointerdown", "keydown"].forEach(e => removeEventListener(e, end));
    removeEventListener("resize", fit);
    intro.remove();
  };

  // a page opened in a background tab waits until someone looks at it
  const visible = () => new Promise(done => {
    if (!document.hidden) return done();
    document.addEventListener("visibilitychange", () => done(), { once: true });
  });

  // The logo as a solid body for the flight, ready before the film starts. Without WebGL the flat logo flies.
  const body = new Promise((done, fail) => {
    const script = document.createElement("script");
    script.src = "assets/js/logo3d.js";
    script.onload = () => PR_logo3d(canvas).then(draw => { pose(draw, 0); done(draw); }).catch(fail);
    script.onerror = fail;
    document.head.append(script);
  }).catch(() => null);

  const closer = t => FINAL_SIZE ** (t ** 2.2); // speed rises evenly from zero: the logo creeps out, then rushes past

  // It turns while it comes closer, and faces the viewer again as they pass through it. t: 0 at rest, 1 past the viewer
  const pose = (draw, t) => {
    const swing = Math.sin(Math.PI * Math.min(t * 1.08, 1) ** 1.15);
    const unit = Math.max(innerWidth / film.w, innerHeight / film.h);
    draw({ near: closer(t), yaw: -.75 * swing, pitch: .32 * swing, solid: Math.min(t * 5, 1), unit });
  };

  const flySolid = draw => new Promise(done => {
    pose(draw, 0);
    canvas.style.visibility = "visible";
    logo.style.visibility = "hidden";
    const start = performance.now();
    const step = now => {
      const t = Math.min(Math.max(now - start, 0) / FLIGHT, 1);
      pose(draw, t);
      t < 1 && intro.isConnected ? requestAnimationFrame(step) : done();
    };
    requestAnimationFrame(step);
  });

  const flyFlat = () => play(logo, { transform: Array.from({ length: 41 }, (_, i) => `scale(${.25 * closer(i / 40)})`) }, FLIGHT, "linear");

  const filmDone = () => new Promise(done => {
    const late = setTimeout(done, PATIENCE);
    const watch = () => video.ended || video.currentTime >= LOGO_AT ? done() : requestAnimationFrame(watch);
    video.addEventListener("playing", () => { clearTimeout(late); watch(); }, { once: true });
    video.addEventListener("error", done, { once: true });
    video.addEventListener("canplaythrough", async () => { // enough loaded to run without a stall
      await Promise.race([body, wait(500)]); // the graphics card prepares the 3D logo now, not in the middle of the film
      video.play().catch(done);
    }, { once: true });
    video.src = film.src;
  });

  // White logo on the cake's pink: it stands for a moment, then flies past the viewer while the pink gives way to the site
  const showLogo = async () => {
    intro.classList.add("is-logo");
    play(ground, { opacity: [0, 1] }, 80);
    play(mark, { opacity: [0, 1] }, 80);
    await Promise.all(name.map(el => play(el, { opacity: [0, 1] }, 200)));
    const [draw] = await Promise.all([Promise.race([body, wait(HOLD + 300)]), wait(HOLD)]);
    video.remove(); // the pink ground covers it by now and is about to fade
    setTimeout(reveal, .2 * FLIGHT);
    play(ground, { opacity: [1, 0] }, .65 * FLIGHT, "ease-in-out", .1 * FLIGHT);
    [logo, canvas].forEach(el => play(el, { opacity: [1, 0] }, .15 * FLIGHT, "ease-in", .85 * FLIGHT));
    await (draw ? flySolid(draw) : flyFlat());
  };

  fit();
  addEventListener("resize", fit);
  ["pointerdown", "keydown"].forEach(e => addEventListener(e, end));
  visible().then(filmDone).then(showLogo).then(end);
})();
