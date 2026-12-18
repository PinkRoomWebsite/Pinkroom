# PINK ROOM — website prototype

First rough prototype of the PINK ROOM agency website. Static HTML/CSS/JS, no build step, ready for GitHub Pages.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Structure

| Path | What |
| --- | --- |
| `index.html` | Landing page: header with clock, hero wordmark, statement, showreel, work (grid/index), disciplines, about & team, footer |
| `project.html#<slug>` | Project detail page, rendered from the data file |
| `assets/js/data.js` | **All projects, team and clock cities.** Edit texts here. `[TBC]` = draft text to check |
| `assets/js/main.js` | Interactions (cursor, clock, scroll effects, video modal, easter egg) |
| `assets/css/style.css` | Styles. Colours and fonts live in `:root` at the top |
| `assets/img`, `assets/video` | Web-optimised photos and the Raiden loop |
| `assets/logo` | Logo traced to SVG (wordmark split into PINK / ROOM, topo mark) |

## Fonts

- **Courier Prime** (typewriter, body & meta) — SIL Open Font License, self-hosted.
- **Archivo** (variable, expanded widths, headlines) — SIL Open Font License, self-hosted.
- **Accent script**: uses *Zapfino Extra LT Pro* if it is installed / licensed. Until a webfont licence is bought, **Pinyon Script** (OFL) is the stand-in. To switch, add the licensed `.woff2` to `assets/fonts/` and point the `PR Script` `@font-face` at it.

## Easter eggs

1. Type `dare` anywhere on the page.
2. Hover the top bar and type `affe`.
