# PINK ROOM — website

Website of PINK ROOM, a creative production house from Salzburg.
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
├── favicon.svg
└── assets/
    ├── css/style.css     All styles. Colours, fonts and spacing are variables at the top (:root)
    ├── js/data.js        ← CONTENT: projects, team, clock cities. Edit texts here
    ├── js/main.js        Interactions (cursor, clock, altimeter, showreel, index, easter eggs)
    ├── js/dare.js        The floating "We dare." (weight, spin, starling flock). Tuning values in CONFIG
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
  `youtube: "VIDEO_ID"` adds a film player on the detail page.
  Text marked `[TBC]` is a draft and still needs to be written by the team.
- **Team**: names and roles.
- **Clock cities**: city name, time zone ([list](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones)) and coordinates.

### Adding a project

1. Export the images as JPEG, about 1600 px on the long side, and put them into `assets/img/` with a lowercase name, e.g. `newclient-01.jpg`.
2. Copy an existing block in `data.js`, give it a new `slug` (lowercase, dashes only), and update the texts and image paths.
3. The detail page is then reachable at `project.html#your-slug`.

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

## How we work with GitHub

- **`main`** is the live version of the website. Nobody commits to it directly.
- Every change happens on its own **branch** (e.g. `feature/new-project-head`), and is merged into `main` through a **pull request**. The pull request is where changes are reviewed and discussed.
- Once a hosting service (Netlify, Vercel, Cloudflare Pages or GitHub Pages) is connected, every merge into `main` goes online automatically, and every pull request gets its own preview link.

## Deployment

The site is fully static, so any static host works. Recommended: connect this repository to **Netlify** or **Vercel** (free tier), with no build command and the repository root as the publish directory. Then point the domain to it.
