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
  const LOGO_AT = 1.68;   // seconds: the cake has become the flat mark
  const PATIENCE = 2500;  // ms: on a slow connection go on without the film

  let seen = false;
  try { seen = !!localStorage.getItem("pr-intro"); localStorage.setItem("pr-intro", "1"); } catch (e) {}
  // main.js reveals the page when there is no intro
  const again = location.hash === "#intro"; // index.html#intro plays it once more
  if (!again && (seen || location.hash || matchMedia("(prefers-reduced-motion: reduce)").matches)) { intro.remove(); return; }

  const film = innerWidth < innerHeight ? FILMS.tall : FILMS.wide;
  const video = intro.querySelector("video");
  const [paper, logo, mark, ...name] = intro.querySelectorAll(".intro__paper, .intro__logo, .intro__logo i");
  const fit = () => intro.style.setProperty("--s", Math.max(innerWidth / film.w, innerHeight / film.h));
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const play = (el, frames, duration, easing = "ease-out", delay = 0) => el.animate(frames, { duration, easing, delay, fill: "both" }).finished;

  const reveal = () => document.body.classList.add("is-loaded"); // the page's own entrance, see main.js

  const end = () => {
    reveal();
    ["pointerdown", "keydown"].forEach(e => removeEventListener(e, end));
    removeEventListener("resize", fit);
    intro.remove();
  };

  const filmDone = () => new Promise(done => {
    const late = setTimeout(done, PATIENCE);
    const watch = () => video.ended || video.currentTime >= LOGO_AT ? done() : requestAnimationFrame(watch);
    video.addEventListener("playing", () => { clearTimeout(late); watch(); }, { once: true });
    video.addEventListener("error", done, { once: true });
    video.src = film.src;
    video.play().catch(done);
  });

  const showLogo = async () => {
    intro.classList.add("is-logo");
    play(paper, { opacity: [0, 1] }, 120);
    play(mark, { opacity: [0, 1] }, 120);
    name.forEach(el => play(el, { opacity: [0, 1], filter: ["blur(8px)", "blur(0)"] }, 260));
    await wait(420);
    video.remove(); // the paper covers it by now and is about to fade
    setTimeout(reveal, 200);
    play(paper, { opacity: [1, 0] }, 400, "ease-in", 120);
    play(logo, { opacity: [1, 1, 0] }, 620, "linear");
    await play(logo, { transform: ["none", "scale(16)"] }, 620, "cubic-bezier(.7, 0, .85, .35)");
  };

  fit();
  addEventListener("resize", fit);
  ["pointerdown", "keydown"].forEach(e => addEventListener(e, end));
  filmDone().then(showLogo).then(end);
})();
