<div align="center">

# NEXFORM

**Your next form.** A concept site for a fictional maker of cyber-implants, built as a front-end portfolio piece.
[Open the live demo](https://nexform.dzlabs.workers.dev/)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-3-0AE448?style=flat-square&logo=greensock&logoColor=black)
![Lenis](https://img.shields.io/badge/Lenis-smooth%20scroll-111111?style=flat-square)
![License: MIT](https://img.shields.io/badge/code-MIT-e6ff2e?style=flat-square)

![NEXFORM home page: hero with the Helix Arm render, live telemetry and the Drop 01 countdown](docs/screenshots/hero.webp)

</div>

## About

NEXFORM is a multi-page marketing site for a cyberware brand that does not exist: six implants, three tiers each, sold out of a back-alley clinic in a city called Obsidian Bay. The goal of the project was to push a static site as far as it can go visually while keeping the code framework-free, fast and accessible.

The look borrows from game interfaces rather than from typical landing pages: HUD panels, scan lines, chamfered frames, glitch and RGB-split effects, a boot screen and page transitions that feel like a system routing a signal. One acid accent colour on a near-black palette carries the whole brand.

> This is a concept / portfolio project. NEXFORM, its products, people and places are fictional.

## Highlights

- **Boot sequence and page transitions.** The logo assembles from shards with a loading log on the first visit; every later navigation closes and reopens eight HUD bands over the page.
- **Cyberware map.** A scroll-driven body scan (pinned with ScrollTrigger) that finds the six implant slots one by one and wires each to its card.
- **The Vault.** An 18-item inventory with filtering, sorting (animated with GSAP Flip), an inspector, and a side-by-side compare of up to three builds.
- **Spec sheets.** One template, `/implant/?id=…`, renders every build from a single data module, with hotspots on the render, stat bars ranked against the whole drop and an install timeline.
- **Find a ripper.** A city map drawn on `<canvas>`: pan, zoom, pinch, fly-to animation, filters and keyboard shortcuts.
- **The Lab, Street logs, Support, Encrypted line.** Long-form pages with archive viewers, a pixel-resolve image transition, an FAQ, a fake terminal and a custom 404.
- **Signature effects.** Text scramble, RGB glitch, film grain generated once per session, signal drops and a custom cursor. All of them respect `prefers-reduced-motion`.

## Screenshots

| | |
|---|---|
| ![Cyberware map: body scan with six implant slots](docs/screenshots/cyberware.webp) | ![The Vault: filterable inventory with inspector](docs/screenshots/vault.webp) |
| **Cyberware map**: scroll-driven body scan | **The Vault**: filter, sort, inspect, compare |
| ![Implant spec sheet: Helix Titan](docs/screenshots/implant.webp) | ![Find a ripper: interactive city map](docs/screenshots/map.webp) |
| **Spec sheet**: hotspots, tiers, pricing | **Find a ripper**: canvas city map |

![The Lab page](docs/screenshots/lab.webp)

## Tech stack

| Area | Choice | Why |
|---|---|---|
| Build | [Vite 8](https://vite.dev) in multi-page mode | Every page is a real HTML entry: fast static output, no client router |
| Language | Vanilla JavaScript (ES modules), HTML5, modern CSS | No framework overhead for a content site; full control over the DOM |
| Animation | [GSAP 3](https://gsap.com) with ScrollTrigger, Flip and ScrambleText | Timeline control, scroll-linked pins and layout animations |
| Scrolling | [Lenis](https://lenis.darkroom.engineering) | Smooth scrolling that stays in sync with ScrollTrigger |
| Fonts | [Fontsource](https://fontsource.org): Big Shoulders Display, Rajdhani, JetBrains Mono | Self-hosted, so there are no third-party requests |
| Graphics | `<canvas>`, inline SVG, WebP | City map and sparklines drawn in code; renders shipped in 480 px and 1000 px versions |

The site runs with no back end, no analytics, no CDN and no cookies. The reserve form is a front-end simulation and sends nothing anywhere.

## Getting started

**Requirements:** Node.js `20.19+` or `22.12+` (required by Vite 8).

```bash
git clone https://github.com/<your-user>/nexform.git
cd nexform
npm install
npm run dev        # http://localhost:5173
```

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Build the static site into `dist/` |
| `npm run preview` | Serve the production build locally |

### Configuration

Canonical and Open Graph URLs are filled in at build time from one variable:

```bash
cp .env.example .env
# then set your own domain, no trailing slash
VITE_SITE_URL=https://your-domain.com
```

Without a `.env` the build falls back to the placeholder `https://nexform.example`.

### Deployment

`dist/` is a plain static folder and can go to any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages). Point the host's "not found" page to `404.html`. The dev and preview servers already behave this way: they serve `404.html` with a real 404 status for unknown routes.

## Project structure

```text
nexform/
├── index.html              # landing: boot, hero, cyberware map, line-up, protocol, logs, reserve
├── vault/  implant/  lab/  logs/  line/  support/  map/
│   └── index.html          # one folder per page = clean URLs (/vault/, /lab/ …)
├── 404.html
├── public/assets/          # served as-is: images (WebP), Open Graph cards, favicon
├── src/
│   ├── js/
│   │   ├── main.js         # entry: imports styles, runs the modules each page needs
│   │   ├── data.js         # single source of truth: implants, tiers, specs, logs
│   │   ├── utils.js        # shared helpers: DOM, formatting, safe storage, clocks
│   │   ├── boot.js  transit.js  fx.js  cursor.js  scroll.js  header.js
│   │   └── hero.js  cyberware.js  lineup.js  vault.js  implant.js  map.js  lab.js …
│   └── css/
│       ├── tokens.css      # design tokens: colours, type, spacing, easing
│       ├── base.css  components.css  effects.css
│       └── <page>.css      # one stylesheet per page or section
├── docs/screenshots/       # images for this README
└── vite.config.js          # MPA entries + 404 handling for dev and preview
```

## Architecture notes

- **Data-driven pages.** Products, tiers, specs and testimonials live in `src/js/data.js`. The Vault, the spec sheets, the line-up and the cyberware map are all rendered from it, so a new implant is one data entry and two images.
- **One entry, per-page modules.** `main.js` reads `<body data-page>` and starts only the modules that page needs. Each module returns early when its root element is missing, and each runs in isolation, so one failing feature cannot stop the rest of the page.
- **Design tokens.** Colours, fonts, cuts and easings are CSS custom properties in `tokens.css`. The chamfered frame is a single reusable `.chamfer` component: a `clip-path` shape with a border drawn by two stacked layers.
- **Performance.** Implant renders ship in two sizes behind `srcset`. The film grain is generated off the main thread once per session and cached. Animation loops pause off-screen and in background tabs. Fonts are self-hosted and preloaded.
- **Resilience.** Web Storage access goes through a guarded wrapper, so the site still works with site data blocked. URL parameters are only ever used as lookup keys (`Map`), never as markup.

## Accessibility

- `prefers-reduced-motion` turns off the boot animation, page transitions, glitch, scramble and every CSS loop.
- Every control is reachable from the keyboard, with visible focus on the chamfered shapes (the clip-path would hide a normal outline). Tab lists use roving tabindex with arrow keys, the custom listboxes support Arrow/Home/End/Enter/Escape, and menus and sheets move focus in and return it on close.
- The page shortcuts `Q`/`E` (previous/next page) and `R` (reset the map) ignore modifier keys and form fields.
- The markup is semantic: landmarks, one `h1` per page, `alt` text on every image and labelled form fields with announced errors. Purely decorative layers are hidden from assistive technology.

## Browser support

The site targets current evergreen browsers (Chrome, Edge, Firefox and Safari, latest two versions) on desktop and mobile. Layouts are tuned from 360 px phones up to wide desktop screens.

## License

The **source code** is released under the [MIT License](LICENSE).

The **NEXFORM name, logo, copy and visual assets** (renders and photos in `public/assets/` and `docs/`) were created for this project and are **not** covered by the MIT License. All rights are reserved. Please do not reuse them in your own projects.
