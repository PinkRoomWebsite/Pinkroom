/*
  PINK ROOM: intro on the first visit (home page only).
  A short film turns the cake into the logo mark. Then the same logo, drawn as SVG, takes over:
  the name comes in, the logo flies towards the viewer and past, and the site shows behind it.
  Runs right after its markup, so the page never shows first. A click or key skips it.
  The film is made in the project folder kuchen-3d (quelle/intro.py).
*/
(() => {
  const intro = document.querySelector(".intro");
  const FILMS = { wide: { src: "assets/video/intro.mp4", w: 1280, h: 720 }, tall: { src: "assets/video/intro-phone.mp4", w: 720, h: 1280 } };
  const LOGO_AT = 2.24;   // seconds: the cake has become the flat mark
  const HOLD = 500;       // ms: the finished logo stands still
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

  const filmDone = () => new Promise(done => {
    const late = setTimeout(done, PATIENCE);
    const watch = () => video.ended || video.currentTime >= LOGO_AT ? done() : requestAnimationFrame(watch);
    video.addEventListener("playing", () => { clearTimeout(late); watch(); }, { once: true });
    video.addEventListener("error", done, { once: true });
    video.addEventListener("canplaythrough", () => video.play().catch(done), { once: true }); // enough loaded to run without a stall
    video.src = film.src;
  });

  // White logo on the cake's pink: it stands for a moment, then comes closer, slowly at first, and rushes past
  const showLogo = async () => {
    intro.classList.add("is-logo");
    play(ground, { opacity: [0, 1] }, 80);
    play(mark, { opacity: [0, 1] }, 80);
    await Promise.all(name.map(el => play(el, { opacity: [0, 1] }, 200)));
    await wait(HOLD);
    video.remove(); // the pink ground covers it by now and is about to fade
    setTimeout(reveal, 450);
    play(ground, { opacity: [1, 0] }, 430, "ease-in", 330);
    play(logo, { opacity: [1, 0] }, 280, "ease-in", 570);
    await play(logo, { transform: ["scale(.25)", "scale(3.5)"] }, 850, "cubic-bezier(.6, .04, .9, .35)");
  };

  fit();
  addEventListener("resize", fit);
  ["pointerdown", "keydown"].forEach(e => addEventListener(e, end));
  visible().then(filmDone).then(showLogo).then(end);
})();
