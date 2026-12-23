# PINK ROOM — website

Website of PINK ROOM, a production house from Salzburg.
Static HTML, CSS and JavaScript. No framework, no build step: what is in this repo is exactly what goes online.

## Run it locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Any static file server works (`npx serve`, VS Code Live Server, …). Opening `index.html` directly from the disk mostly works too, but videos and fonts behave best through a server.

## Folder structure

```
.
├── index.html            Landing page: header, showreel, about text, work (index + grid), what we do, team, footer
├── project.html          Project detail page. Which project is shown comes from the link: project.html#contour
├── contact.html         Contact: a postcard to write or draw on, with the sender's details
├── imprint.html          Imprint (§ 5 ECG, § 25 MedienG). Pink [TBC: …] marks details still missing
├── privacy.html          Privacy policy (GDPR). Update it when hosting, analytics or embeds change
├── 404.html              Page for unknown addresses (the host serves it automatically)
├── _headers              Security headers incl. Content-Security-Policy (Netlify / Cloudflare Pages format)
├── robots.txt
├── favicon.svg, apple-touch-icon.png
├── tools/stamp.py        Draws the cloth stamp of the contact page (assets/img/stamp.webp)
├── tools/check.js        Automatic check of all pages at 21 screen sizes (see "Checking the site")
└── assets/
    ├── css/style.css     All styles. Colours, fonts and spacing are variables at the top (:root)
    ├── js/data.js        ← CONTENT: projects, team, clock cities. Edit texts here
    ├── js/main.js        Interactions (cursor, clock, altimeter, showreel, index, easter eggs)
    ├── js/dare.js        The floating "We dare." (weight, spin, starling flock). Tuning values in CONFIG
    ├── js/contact.js     The postcard: pen, undo, sending
    ├── fonts/            Self-hosted webfonts (woff2)
    ├── img/              Web-optimised photos (max 1600–2200 px, JPEG q78)
    ├── video/            Web-optimised videos (H.264 MP4, faststart)
    ├── logo/             Logo as SVG (wordmark split into PINK / ROOM, topo mark)
    └── tex/              Paper and grain textures
```

## Editing content

Everything you normally want to change is in **`assets/js/data.js`**:

- **Projects**: one block per project. The order in the file is the order on the site.
  `featured: true` puts a project into the grid view; every project appears in the index.
  `film: "assets/video/name.mp4"` + `poster` plays our own file instead, muted until clicked. Phones load `name-sm.mp4` (720p).
  `stills: ["a.webp", …]` shows small frames under the film. Export them as 640 px WebP.
  `story` (instead of `gallery`) lays the page out like a magazine, one entry per spread:
  `{ layout, photos, title, text, quote, over }`. The layouts (`lead`, `wide`, `wide-left`, `steps`, `quote`, `cover`, `trio`, `end`) are explained in `style.css`; see Raiden for an example.
  `photos` can also hold clips (`assets/video/name.mp4`, with `name-sm.mp4` and `assets/img/name-poster.jpg`). They run muted while on screen, a click turns the sound on. See Heimat.
  A clip in 4:3 has `-4x3` in its name (`name-4x3.mp4`), so it is shown uncropped. See Contour. Upright reels have `-9x16`.
  A film on YouTube goes in as its link (`https://youtu.be/VIDEO_ID`). It shows the project cover and loads only after a click. See El Tony.
  `credits: { Photographer: "Name" }` adds lines to the project info, for people outside the crew.
  `next: "slug"` picks the project that opens from the bottom of the page. Without it, the next one in the list follows.
  Text marked `[TBC]` is a draft and still needs to be written by the team.
- **Team**: names and roles.
- **Clock cities**: city name and time zone ([list](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones)).

### Adding a project

1. Export the images as JPEG or WebP (WebP is about half the size) in sRGB, about 1600 px on the long side, and put them into `assets/img/` with a lowercase name, e.g. `newclient-01.jpg`.
2. Run `python3 tools/small-images.py`. It makes an 800 px WebP copy (`newclient-01-sm.webp`) that phones and small tiles load instead of the original.
3. Copy an existing block in `data.js`, give it a new `slug` (lowercase, dashes only), and update the texts and image paths.
4. The detail page is then reachable at `project.html#your-slug`.

## Fonts and licences

- **Courier Prime** (typewriter, body text) — SIL Open Font License.
- **Archivo** (variable, expanded widths, headlines) — SIL Open Font License.
- **Accent script**: uses *Zapfino Extra LT Pro* when it is installed / licensed. Until a webfont licence is bought, **Pinyon Script** (OFL) is the stand-in. To switch, add the licensed `.woff2` to `assets/fonts/` and point the `PR Script` `@font-face` in `style.css` at it.

## Responsive behaviour

The layout is tested on phones (portrait and landscape), tablets, laptops and large screens (up to 2560 px).
Breakpoints live at the end of `style.css`: `1100px` (tablet), `820px` (phone), a landscape rule for short screens, and `1800px` for large displays. Hover-only effects are switched off on touch devices, and all motion respects *reduce motion* in the system settings.

## Easter eggs

1. Type `dare` anywhere on the page.
2. Hover the top bar and type `affe`.

3. Click **Do you dare?** in the footer for a paper plane flight through our studio (see below).

## Paper plane

A small game drawn like the site: ink lines on paper, the plane in pink. Nothing of it loads until someone clicks "Do you dare?".

Two rooms, picked by `ROOM` at the top of `flight.js`:
- `"studio"` (current): our studio after the floor plan, with the fridge intro and the five of us.
- `"bathroom"`: the bathroom from Pascal's video. It starts on the shelf above the toilet.

The plane is fingernail sized (about 1.5 cm) in both rooms.

Collect the 5 El Tony cans; they float at random spots every flight and each one makes you a little faster. Touch anything and you crash. All 5: slow motion, the picture warps back to the site and you wake up.

Controls: hold `W` (or `Space`) to rise, let go to sink, `A` / `D` turn, `Enter` skips the intro, `Esc` menu, then `Enter` to quit. On phones and tablets the finger is a joystick: drag up to rise, down to sink, sideways to turn.

```
assets/game/
├── flight.js            Start, zoom in/out, keyboard, menu, game loop, win sequence (slow motion, warp, waking up)
├── plane.js             Flight physics and the chase camera. Feel values in CONFIG at the top
├── bathroom.js          ← ROOM (alternative): the bathroom, its furniture, can spots and intro
├── studio.js            ← ROOM (current): floor plan (Büro + Lager), pillars, beams, windows, fridge, can spots
├── furniture.js         ← Placeholder desks, counter, sofa, shelves, cases, light stands (LAYOUT at the top)
├── intro.js             The studio's fridge opening scene; timings in SCRIPT
├── cans.js              The El Tony cans
├── sketch.js            The drawing style: paper solids with ink outlines
├── flight.css           Styles of the game (loaded on start)
└── vendor/three.min.js  three.js r187, only the parts we use
```

- The studio follows our floor plan (1. Büro and 2. Lager) at real size. Heights, pillars, beams and windows are taken from the video tour, so they are close, not exact.
- Rebuilding three.js (only needed to update it or use more of it): add the names to `tools/three-entry.js`, then

  ```bash
  npm i --no-save three@0.187.0 esbuild
  npx esbuild tools/three-entry.js --bundle --minify --format=esm --legal-comments=eof --outfile=assets/game/vendor/three.min.js
  ```

## How we work with GitHub

- **`main`** is the live version of the website. Nobody commits to it directly.
- Every change happens on its own **branch** (e.g. `feature/new-project-head`), and is merged into `main` through a **pull request**. The pull request is where changes are reviewed and discussed.
- Once a hosting service (Netlify, Vercel, Cloudflare Pages or GitHub Pages) is connected, every merge into `main` goes online automatically, and every pull request gets its own preview link.

## Checking the site

`tools/check.js` opens every page at 21 phone, tablet and desktop sizes (portrait and landscape) and reports horizontal scrolling, content outside the screen, tap targets under 24 px, console errors, missing files, requests to other servers and Content-Security-Policy violations. It also clicks through the flows that broke before (menu from the hero, clock list, email link, keyboard, no JavaScript).

```bash
npm i --no-save playwright && npx playwright install chromium   # once
python3 -m http.server 8000 &
node tools/check.js
```

## The postcard (contact page)

Visitors draw or type a note (or both on the same card), add name, company and email, and press "Send note". `PR_NOTE` at the end of `data.js` says where it goes:

- `endpoint` set: the note is sent there in the background as a multipart form (`name`, `company`, `email`, `message` with the typed words, and `note`, a PNG of the whole card, if something was drawn). Any form service or small server function that accepts files and answers with 200 works. If it runs on another domain, add that domain to `connect-src` in `_headers`.
- `endpoint` empty (now): the picture is saved to the visitor's downloads and their mail program opens with everything filled in; they attach the picture themselves. Meant as a stopgap until the hosting is decided.

Before going live, name the service in `privacy.html` (section "Handwritten notes").

## Deployment

The site is fully static, so any static host works. Recommended: connect this repository to **Netlify** or **Vercel** (free tier), with no build command and the repository root as the publish directory. Then point the domain to it.

Before going live:
- `_headers` sets the security headers (Netlify and Cloudflare Pages read it; on Vercel the same values go into `vercel.json`). If a new outside service is added (e.g. Vimeo, analytics), add its host to the Content-Security-Policy and to `privacy.html`.
- Once the domain is known: add `og:url`, `og:image` and a canonical link to each page, a `sitemap.xml`, and its address to `robots.txt`.
- No inline `<script>` or `style="…"` in the HTML: the Content-Security-Policy blocks them. Put code into `assets/js`.
