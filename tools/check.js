/*
  Site check: every page at phone, tablet and desktop sizes, plus the flows that broke before.
  Needs Node and Playwright (npm i --no-save playwright && npx playwright install chromium).
  Run:  python3 -m http.server 8000   then   node tools/check.js   (or BASE=http://… node tools/check.js)
  Prints one line per problem and exits with 1 if there was any.
*/
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const BASE = (process.env.BASE || "http://localhost:8000").replace(/\/$/, "");
const PAGES = ["index.html", "project.html#untouched-height", "project.html#heimat", "project.html#red-bull-bora-hansgrohe", "project.html#zwicker", "project.html#pas-normal", "project.html#schoeffel-dna", "project.html#ogso", "project.html#contour", "project.html#el-tony", "project.html#season-notes", "project.html#kohla-corse", "project.html#stoneman", "imprint.html", "privacy.html", "contact.html"];
const SIZES = [ // width, height, touch
  [320, 640, 1], [360, 780, 1], [375, 667, 1], [390, 844, 1], [414, 896, 1], [430, 932, 1], [600, 960, 1],
  [768, 1024, 1], [820, 1180, 1], [1024, 1366, 1], [1280, 800], [1440, 900], [1600, 900], [1920, 1080], [2560, 1440],
  [568, 320, 1], [844, 390, 1], [1180, 820, 1], [1366, 1024, 1], [1366, 600], [3440, 1440],
];
// the Content-Security-Policy from _headers, applied here so a violation shows up as an error
const CSP = fs.readFileSync(path.join(__dirname, "..", "_headers"), "utf8").match(/Content-Security-Policy: (.*)/)[1]
  .replace(/; upgrade-insecure-requests/, "");

const problems = [];
const fail = (where, what) => { problems.push(`${where}: ${what}`); console.log(`✗ ${where}: ${what}`); };

async function open(ctx, url, where) {
  const pg = await ctx.newPage();
  pg.on("console", m => m.type() === "error" && fail(where, "console: " + m.text().slice(0, 160)));
  pg.on("pageerror", e => fail(where, "script error: " + e.message));
  pg.on("response", r => r.status() >= 400 && fail(where, `${r.status()} ${r.url()}`));
  pg.on("request", r => /^https?:/.test(r.url()) && !r.url().startsWith(BASE) && fail(where, "external request " + r.url()));
  await pg.route(BASE + "/**", async route => {
    const res = await route.fetch();
    route.fulfill({ response: res, headers: { ...res.headers(), "content-security-policy": CSP } });
  });
  await pg.goto(`${BASE}/${url}`, { waitUntil: "load" });
  await pg.waitForTimeout(1200);
  return pg;
}

(async () => {
  const browser = await chromium.launch();

  for (const [w, h, touch] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch });
    for (const p of PAGES) {
      const where = `${w}×${h} ${p}`;
      const pg = await open(ctx, p, where);
      await pg.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); }
        scrollTo(0, 0);
      });
      const r = await pg.evaluate(() => {
        const vw = document.documentElement.clientWidth, out = [];
        if (document.documentElement.scrollWidth > vw) out.push(`horizontal scroll (${document.documentElement.scrollWidth} > ${vw})`);
        document.querySelectorAll("main *, footer *, .bar *").forEach(el => {
          const cs = getComputedStyle(el), b = el.getBoundingClientRect();
          if (!b.width || cs.visibility === "hidden" || el.closest("[aria-hidden=true], .hero, .reel, .p-hero, .p-film__player, .clip, .menu, .sr, .skip, .p-stills")) return; // cropped on purpose by their box; the stills scroll sideways on phones
          if (b.right > vw + 1 || b.left < -1) out.push(`outside the screen: ${el.className || el.tagName}`);
        });
        // WCAG 2.5.8: 24 × 24 px, links inside running text are exempt
        document.querySelectorAll("a, button").forEach(el => {
          if (el.closest(".legal p, .p-text p, .card__send p")) return;
          const b = el.getBoundingClientRect(), cs = getComputedStyle(el);
          if (!b.width || cs.visibility === "hidden" || el.closest("[aria-hidden=true], .menu, .skip, .clock__list, .bar.is-hidden")) return;
          if (b.height < 23.5) out.push(`small tap target ${Math.round(b.width)}×${Math.round(b.height)}: ${(el.textContent.trim() || el.getAttribute("aria-label") || "").slice(0, 24)}`);
        });
        // four type sizes, one for details, and three typefaces, on every page (script words set inside the logo area included)
        const text = [...document.querySelectorAll("body *")].filter(el => !el.closest("script, noscript, style") && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).map(el => getComputedStyle(el));
        const sizes = new Set(text.map(cs => cs.fontSize)), fonts = new Set(text.map(cs => cs.fontFamily));
        if (sizes.size > 5) out.push(`more than 5 type sizes: ${[...sizes].join(", ")}`);
        if (fonts.size > 3) out.push(`more than 3 typefaces: ${[...fonts].join(" | ")}`);
        return [...new Set(out)];
      });
      r.forEach(x => fail(where, x));
      await pg.close();
    }
    await ctx.close();
  }

  // flows
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  let pg = await open(phone, "index.html", "phone flows");
  await pg.locator(".hero [data-menu]").tap();
  await pg.waitForTimeout(500);
  if (!await pg.evaluate(() => document.body.classList.contains("menu-open"))) fail("phone", "menu does not open from the hero");
  if (!await pg.locator(".bar [data-menu]").isVisible()) fail("phone", "no Close button while the menu is open");
  await pg.locator(".bar [data-menu]").tap();
  await pg.waitForTimeout(300);
  if (await pg.evaluate(() => document.body.classList.contains("menu-open"))) fail("phone", "menu does not close");
  await pg.locator(".hero .clock__btn").tap();
  await pg.waitForTimeout(500);
  const list = await pg.evaluate(() => { const r = document.querySelector(".hero .clock__list").getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; });
  if (!list) fail("phone", "clock list cut off");
  await pg.close();
  await phone.close();

  const desk = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  pg = await open(desk, "index.html", "desktop flows");
  await pg.locator(".foot__cols a[href^=mailto]").click({ noWaitAfter: true });
  await pg.waitForTimeout(900);
  if (await pg.evaluate(() => document.querySelector(".curtain").classList.contains("on"))) fail("desktop", "page goes blank after the email link");
  await pg.reload();
  await pg.waitForTimeout(800);
  await pg.keyboard.press("Tab");
  if (await pg.evaluate(() => !document.activeElement.classList.contains("skip"))) fail("desktop", "first Tab is not the skip link");
  for (let i = 0; i < 12; i++) await pg.keyboard.press("Tab");
  if (await pg.evaluate(() => !!document.activeElement.closest(".clock__list"))) fail("desktop", "closed clock list is focusable");
  await pg.goto(`${BASE}/project.html#el-tony`);
  await pg.waitForTimeout(800);
  if (!await pg.locator(".embed figcaption").isVisible()) fail("desktop", "no YouTube note under the film");
  await pg.close();

  // the postcard: nothing leaves while something is missing, then the note arrives with its picture
  pg = await open(desk, "contact.html", "postcard");
  await pg.route("**/data.js", async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace('endpoint: ""', 'endpoint: "note-test"') }); });
  let sent = null;
  await pg.route("**/note-test", r => { sent = r.request().postDataBuffer().toString("latin1"); r.fulfill({ status: 200, body: "{}" }); });
  await pg.reload();
  await pg.waitForTimeout(1500);
  await pg.locator("[data-send]").click();
  if (sent || !/empty/.test(await pg.locator("[data-status]").textContent())) fail("postcard", "an empty card can be sent");
  const pad = await pg.locator("canvas[data-pen]").boundingBox();
  await pg.mouse.move(pad.x + 80, pad.y + 80);
  await pg.mouse.down();
  await pg.mouse.move(pad.x + 300, pad.y + 200, { steps: 20 });
  await pg.mouse.up();
  await pg.locator("[data-mode]").click();
  await pg.keyboard.type("Typed words");
  await pg.locator("[data-mode]").click();
  if (!await pg.locator("[name=message]").isVisible()) fail("postcard", "typed words disappear while drawing");
  await pg.mouse.move(pad.x + 40, pad.y + 60);
  await pg.mouse.down();
  await pg.mouse.move(pad.x + 260, pad.y + 60, { steps: 10 });
  await pg.mouse.up();
  await pg.locator("[data-undo]").click();
  if (await pg.locator("[data-undo]").isDisabled()) fail("postcard", "the pen does not draw over typed words");
  await pg.locator("[name=name]").fill("Test");
  await pg.locator("[name=email]").fill("not an address");
  await pg.locator("[data-send]").click();
  if (sent || !/email/.test(await pg.locator("[data-status]").textContent())) fail("postcard", "a wrong email address can be sent");
  await pg.locator("[name=email]").fill("test@example.com");
  await pg.locator("[data-send]").click();
  await pg.waitForTimeout(3500);
  if (!sent || !/name="note"; filename="pink-room-note.png"/.test(sent) || !sent.includes("test@example.com") || !sent.includes("Typed words")) fail("postcard", "note or sender did not arrive");
  if (!/Thank you/.test(await pg.locator("[data-status]").textContent())) fail("postcard", "no thank you after sending");
  await pg.close();
  await desk.close();

  const nojs = await browser.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: false });
  pg = await nojs.newPage();
  await pg.goto(`${BASE}/index.html`);
  if (await pg.locator(".loader").isVisible()) fail("no JavaScript", "loader covers the page");
  await nojs.close();

  await browser.close();
  console.log(problems.length ? `\n${problems.length} problem(s)` : "All checks passed.");
  process.exit(problems.length ? 1 : 0);
})();
